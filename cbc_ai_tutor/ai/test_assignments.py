"""Mwalimu sets work for a grade, learners with a plan see it, and what they hand in is marked."""

import base64
import io
import json
import unittest
from unittest.mock import patch

import frappe
from frappe.utils import add_days, nowdate

from cbc_ai_tutor.ai import assignments
from cbc_ai_tutor.api import common, sync

GRADE = "WORKTEST Grade 4"
AREAS = ("WORKTEST Grade 4 Mathematics", "WORKTEST Grade 4 Science")
TASK = {
	"title": "Share a chapati",
	"description": "1. Draw a round chapati.\n2. Cut it into 4 equal parts and shade 3.\n3. Write the fraction. "
	"Hand in a photo of your drawing.",
}


def reply(data):
	return {
		"text": json.dumps(data),
		"provider": "OpenAI",
		"model": "m",
		"input_tokens": 1,
		"output_tokens": 1,
	}


class TestMwalimuAssignments(unittest.TestCase):
	def setUp(self):
		frappe.set_user("Administrator")
		program = frappe.get_doc({"doctype": "Program", "program_name": GRADE, "program_abbreviation": "WT4"})
		for area in AREAS:
			frappe.get_doc({"doctype": "Course", "course_name": area}).insert()
			program.append("courses", {"course": area})
		program.insert()
		self.subs = []
		for area in AREAS:
			strand = frappe.get_doc({"doctype": "Strand", "strand_name": "One", "subject": area}).insert()
			for n in (1, 2):
				sub = frappe.get_doc(
					{"doctype": "Sub-strand", "name1": f"Topic {n}", "strand": strand.name, "order": n}
				).insert()
				self.subs.append(sub.name)
				frappe.get_doc(
					{
						"doctype": "Lesson",
						"title": f"Lesson {n}",
						"program": GRADE,
						"course": area,
						"strand": strand.name,
						"sub_strand": sub.name,
						"lesson_order": n,
						"published": 1,
					}
				).insert()
		student = frappe.get_doc(
			{"doctype": "Student", "first_name": "Worktest", "student_email_id": "worktest@example.com"}
		)
		student.custom_grade = GRADE
		student.flags.ignore_links = student.flags.ignore_mandatory = True
		self.student = student.insert(ignore_permissions=True).name
		self.scope = frappe._dict(name=self.student, custom_grade=GRADE, custom_school=None)
		frappe.db.set_single_value("CBC Settings", "ai_enabled", 1)
		frappe.db.set_single_value("CBC Settings", "ai_assignments_per_grade", 3)
		for target, value in (
			("commit", None),
			("rollback", None),
		):
			p = patch.object(frappe.db, target, return_value=value)
			p.start()
			self.addCleanup(p.stop)

	def tearDown(self):
		patch.stopall()
		frappe.db.rollback()

	def top_up(self):
		with (
			patch("cbc_ai_tutor.ai.providers.complete", return_value=reply(TASK)) as call,
			patch.object(assignments, "_grades", return_value=[GRADE]),
		):
			result = assignments.top_up()
		return result["written"], call

	def plan(self, active):
		return patch.object(common, "entitlement_for_student", return_value=frappe._dict(active=active))

	def hand_in(self, work, uuid, text="I shaded 3 of 4 parts: 3/4", **payload):
		with self.plan(True), patch.object(assignments, "enqueue_mark") as queued:
			done = sync.handle_assignment_submission(
				self.student, self.scope, {"assignment": work, "answer_text": text, **payload}, {"uuid": uuid}
			)
		queued.assert_called_once_with(done["name"])
		return done["name"]

	def mark(self, name, level, comment="Good equal parts."):
		with patch(
			"cbc_ai_tutor.ai.providers.complete", return_value=reply({"level": level, "comment": comment})
		) as call:
			assignments.mark(name)
		row = frappe.db.get_value(
			"Assignment Submission", name, ["status", "grade_given", "remarks"], as_dict=True
		)
		return row, call

	def test_a_grade_is_filled_once_with_topics_from_every_learning_area(self):
		self.assertEqual(self.top_up()[0], 3)
		self.assertEqual(self.top_up()[0], 0)
		work = frappe.get_all("Assignment", {"by_ai": 1, "grade": GRADE}, ["sub_strand", "assignment_type"])
		self.assertEqual(len({w.sub_strand for w in work}), 3)
		self.assertEqual({w.assignment_type for w in work}, {"Homework", "Assignment", "Project"})

	def test_old_work_closes_after_its_grace_and_is_replaced(self):
		self.top_up()
		first, second, _third = frappe.get_all("Assignment", {"by_ai": 1, "grade": GRADE}, pluck="name")
		frappe.db.set_value("Assignment", first, "due_date", add_days(nowdate(), -1))
		frappe.db.set_value("Assignment", second, "due_date", add_days(nowdate(), -8))
		self.assertEqual(self.top_up()[0], 2)
		self.assertEqual(frappe.db.get_value("Assignment", first, "status"), "Published")
		self.assertEqual(frappe.db.get_value("Assignment", second, "status"), "Closed")

	def test_zero_in_settings_stops_new_work(self):
		frappe.db.set_single_value("CBC Settings", "ai_assignments_per_grade", 0)
		self.assertEqual(self.top_up()[0], 0)

	def test_only_learners_with_a_trial_or_plan_see_it_school_or_not(self):
		self.top_up()
		with self.plan(True):
			self.assertEqual({a.by_ai for a in sync.visible_assignments(self.scope)}, {1})
		with self.plan(False):
			self.assertEqual(sync.visible_assignments(self.scope), [])
		other = frappe._dict(self.scope, custom_grade="Another grade")
		with self.plan(True):
			self.assertEqual(sync.visible_assignments(other), [])

	def test_good_work_is_marked_and_cannot_be_handed_in_again(self):
		self.top_up()
		work = frappe.get_all("Assignment", {"by_ai": 1, "grade": GRADE}, pluck="name")[0]
		name = self.hand_in(work, "w-1")
		row, call = self.mark(name, "Meeting Expectations")
		self.assertEqual((row.status, row.grade_given), ("Reviewed", "Meeting Expectations"))
		self.assertIn("I shaded 3 of 4 parts: 3/4", call.call_args[0][1][0]["content"])
		with self.plan(True), self.assertRaises(sync.SyncRejected):
			sync.handle_assignment_submission(
				self.student, self.scope, {"assignment": work, "answer_text": "x"}, {"uuid": "w-2"}
			)

	def test_weak_work_comes_back_once_to_try_again(self):
		self.top_up()
		work = frappe.get_all("Assignment", {"by_ai": 1, "grade": GRADE}, pluck="name")[0]
		name = self.hand_in(work, "w-1")
		self.assertEqual(self.mark(name, "Below Expectations")[0].status, "Returned")
		self.assertEqual(self.hand_in(work, "w-2"), name)
		self.assertEqual(self.mark(name, "Below Expectations")[0].status, "Reviewed")

	def test_an_unknown_level_marks_nothing(self):
		self.top_up()
		work = frappe.get_all("Assignment", {"by_ai": 1, "grade": GRADE}, pluck="name")[0]
		name = self.hand_in(work, "w-1")
		with self.assertRaises(assignments.providers.AIUnavailable):
			self.mark(name, "100%")
		self.assertEqual(frappe.db.get_value("Assignment Submission", name, "status"), "Submitted")

	def test_a_file_mwalimu_cannot_read_comes_back_without_asking_the_ai(self):
		self.top_up()
		work = frappe.get_all("Assignment", {"by_ai": 1, "grade": GRADE}, pluck="name")[0]
		with patch.object(sync, "_owns_file", return_value=True):
			name = self.hand_in(work, "w-1", text="", attachment="/private/files/work.pdf")
		row, call = self.mark(name, "Meeting Expectations")
		self.assertEqual(row.status, "Returned")
		call.assert_not_called()

	def test_a_screenshot_alone_is_sent_to_be_marked(self):
		from PIL import Image

		self.top_up()
		work = frappe.get_all("Assignment", {"by_ai": 1, "grade": GRADE}, pluck="name")[0]
		picture = io.BytesIO()
		Image.new("RGB", (1080, 2340), "white").save(picture, "PNG")
		file = sync.save_upload(
			"screenshot.png", base64.b64encode(picture.getvalue()).decode(), "Student", self.student
		)
		name = self.hand_in(work, "w-1", text="", attachment=file["file_url"])
		row, call = self.mark(name, "Exceeding Expectations")
		self.assertEqual(row.status, "Reviewed")
		sent = call.call_args.kwargs["images"][0]
		self.assertEqual(sent["mime"], "image/jpeg")
		self.assertEqual(Image.open(io.BytesIO(base64.b64decode(sent["data"]))).height, 2000)
