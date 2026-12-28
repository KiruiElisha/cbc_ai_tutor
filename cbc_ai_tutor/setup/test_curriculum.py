"""A curriculum CSV builds strands, sub-strands and outcomes once, in the order of the file."""

import csv
import re
import unittest

import frappe

from cbc_ai_tutor.patches import separate_human_excretory_system
from cbc_ai_tutor.setup.curriculum import BUNDLED, import_text

GRADE = "CURRTEST 4"
CSV = f"""grade,learning_area,strand,sub_strand,outcome,competency,scope
{GRADE},Mathematics,Numbers,Whole Numbers,read numbers up to 10000,Critical thinking,Place value; Rounding off
{GRADE},Mathematics,Numbers,Whole Numbers,identify place value,
{GRADE},Mathematics,Numbers,Fractions,identify fractions as part of a whole,
{GRADE},Mathematics,Measurement,Length,,
"""


class TestCurriculumImport(unittest.TestCase):
	def setUp(self):
		frappe.set_user("Administrator")
		frappe.get_doc({"doctype": "Program", "program_name": GRADE, "program_abbreviation": "CT"}).insert()

	def tearDown(self):
		frappe.db.rollback()

	def test_the_file_creates_the_course_strands_sub_strands_and_outcomes(self):
		added = import_text(CSV)
		self.assertEqual(added, {"Course": 1, "Strand": 2, "Sub-strand": 3, "Learning Outcome": 3})
		self.assertTrue(
			frappe.db.exists("Program Course", {"parent": GRADE, "course": f"{GRADE} Mathematics"})
		)

	def test_importing_the_same_file_again_adds_nothing(self):
		import_text(CSV)
		self.assertEqual(import_text(CSV), {"Course": 0, "Strand": 0, "Sub-strand": 0, "Learning Outcome": 0})

	def test_items_are_ordered_as_they_appear_in_the_file(self):
		import_text(CSV)
		strands = frappe.get_all(
			"Strand", filters={"subject": f"{GRADE} Mathematics"}, fields=["strand_name", "order"]
		)
		self.assertEqual(
			sorted((s.order, s.strand_name) for s in strands), [(1, "Numbers"), (2, "Measurement")]
		)
		numbers = frappe.db.get_value("Strand", {"subject": f"{GRADE} Mathematics", "strand_name": "Numbers"})
		fractions = frappe.db.get_value("Sub-strand", {"strand": numbers, "name1": "Fractions"}, "order")
		self.assertEqual(fractions, 2)

	def test_the_scope_column_becomes_the_sub_strands_topic_list(self):
		import_text(CSV)
		numbers = frappe.db.get_value("Strand", {"subject": f"{GRADE} Mathematics", "strand_name": "Numbers"})
		description = frappe.db.get_value(
			"Sub-strand", {"strand": numbers, "name1": "Whole Numbers"}, "description"
		)
		self.assertEqual(description, "<ul><li>Place value</li><li>Rounding off</li></ul>")

	def test_a_row_for_a_grade_that_does_not_exist_is_refused_with_its_name(self):
		with self.assertRaisesRegex(frappe.ValidationError, "Grade 99 does not exist"):
			import_text("grade,learning_area,strand,sub_strand\nGrade 99,Maths,Numbers,Counting\n")

	def test_a_row_missing_its_strand_names_the_row_and_column(self):
		with self.assertRaisesRegex(frappe.ValidationError, "Row 2 has no strand"):
			import_text(f"grade,learning_area,strand,sub_strand\n{GRADE},Maths,,Counting\n")

	def test_the_misfiled_grade_7_outcomes_move_to_their_own_sub_strand(self):
		subject = "Grade 7 Integrated Science"
		skin = "Identify parts of human skin and their functions"
		frappe.db.delete("Strand", {"subject": subject})
		import_text(
			"grade,learning_area,strand,sub_strand,outcome\n"
			f"Grade 7,Integrated Science,Living things,Human reproductive system,{skin}\n"
			"Grade 7,Integrated Science,Living things,Human reproductive system,Describe adolescence\n"
		)
		strand = frappe.db.get_value("Strand", {"subject": subject})
		old = frappe.db.get_value("Sub-strand", {"strand": strand})
		separate_human_excretory_system.execute()
		separate_human_excretory_system.execute()
		new = frappe.get_all(
			"Sub-strand", {"strand": strand, "name1": "Human Excretory System"}, pluck="name"
		)
		self.assertEqual(len(new), 1)
		outcomes = {
			sub: frappe.get_all("Learning Outcome", {"sub_strand": sub}, pluck="description")
			for sub in (old, new[0])
		}
		self.assertEqual(outcomes, {old: ["Describe adolescence"], new[0]: [skin]})


class TestBundledCurriculum(unittest.TestCase):
	"""The files shipped with the app."""

	@classmethod
	def setUpClass(cls):
		cls.rows = []
		for file in sorted(BUNDLED.glob("*.csv")):
			with file.open(encoding="utf-8") as f:
				cls.rows += csv.DictReader(f)

	def test_no_grade_is_missing_its_languages_or_mathematics(self):
		areas = {(row["grade"], row["learning_area"]) for row in self.rows}
		wanted = {
			(grade, area)
			for grade in ("PP1", "PP2")
			for area in ("Language Activities", "Mathematical Activities")
		}
		for number in range(1, 10):
			wanted |= {(f"Grade {number}", area) for area in ("English", "Kiswahili", "Mathematics")}
		wanted |= {("Grade 10", area) for area in ("English", "Kiswahili", "Core Mathematics")}
		self.assertEqual(wanted - areas, set())

	def test_no_outcome_is_listed_twice_or_carries_text_from_another_column(self):
		new = [row for row in self.rows if row["grade"] in ("PP1", "PP2", "Grade 10")]
		keys = [
			tuple(row[c] for c in ("grade", "learning_area", "strand", "sub_strand", "outcome"))
			for row in new
		]
		self.assertEqual(len(keys), len(set(keys)))
		stray = re.compile(r"[\ue000-\uf8ff●•]|\(\d+ lessons|By the end|learner is guided", re.IGNORECASE)
		self.assertEqual([key for key in keys if any(stray.search(text) for text in key)], [])
		self.assertEqual([key for key in keys if len(key[3]) > 140 or not key[4]], [])
