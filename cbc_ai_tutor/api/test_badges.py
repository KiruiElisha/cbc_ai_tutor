"""A learner shows a badge to their parent: known badges only, and once each."""

import re
import unittest
from pathlib import Path
from unittest.mock import patch

import frappe

from cbc_ai_tutor.api import badges, sync


class TestBadges(unittest.TestCase):
	def test_an_unknown_badge_is_refused(self):
		with patch.object(badges, "share") as share, self.assertRaises(sync.SyncRejected):
			sync.handle_badge_shared("S1", None, {"badge": "<b>made up</b>"}, {})
		share.assert_not_called()

	def test_a_badge_is_kept_once_and_shown_to_the_parent(self):
		frappe.set_user("Administrator")
		student = frappe.get_doc(
			{
				"doctype": "Student",
				"first_name": "Badgetest",
				"student_email_id": "badgetest@example.com",
			}
		)
		student.flags.ignore_links = student.flags.ignore_mandatory = True
		try:
			student.insert(ignore_permissions=True)
			event = {"at": "2026-12-01 10:00:00"}
			first = sync.handle_badge_shared(student.name, None, {"badge": "streak-3"}, event)
			again = sync.handle_badge_shared(student.name, None, {"badge": "streak-3"}, event)
			self.assertEqual(first["name"], again["name"])
			self.assertEqual([b["name"] for b in badges.shared(student.name)], ["On fire"])
		finally:
			frappe.db.rollback()

	def test_the_app_and_the_server_know_the_same_badges(self):
		source = Path(__file__).parents[2] / "client" / "src" / "lib" / "badges.js"
		if not source.exists():
			self.skipTest("the app's source is not installed here")
		self.assertEqual(set(re.findall(r"^  \['([\w-]+)'", source.read_text(), re.M)), set(badges.BADGES))
