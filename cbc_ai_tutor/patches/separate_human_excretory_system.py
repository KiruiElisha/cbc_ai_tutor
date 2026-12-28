"""Grade 7 Integrated Science: the skin and urinary system outcomes get their own sub-strand.

They were imported under Human reproductive system. KICD lists them under Human Excretory System.
Moving them, before the bundled curriculum is imported again, keeps what is linked to them.
"""

import csv

import frappe

from cbc_ai_tutor.setup.curriculum import BUNDLED, scope_html

SUBJECT = "Grade 7 Integrated Science"
OLD = "Human reproductive system"
NEW = "Human Excretory System"


def execute():
	with (BUNDLED / "grade-7.csv").open(encoding="utf-8") as file:
		rows = [
			row
			for row in csv.DictReader(file)
			if row["learning_area"] == "Integrated Science" and row["sub_strand"] == NEW
		]
	for strand in frappe.get_all("Strand", filters={"subject": SUBJECT}, pluck="name"):
		old = frappe.db.get_value("Sub-strand", {"strand": strand, "name1": OLD})
		if old:
			move(strand, old, rows)


def move(strand: str, old: str, rows: list[dict]) -> None:
	outcomes = frappe.get_all(
		"Learning Outcome",
		filters={"sub_strand": old, "description": ("in", [row["outcome"] for row in rows])},
		pluck="name",
	)
	if not outcomes:
		return
	new = frappe.db.get_value("Sub-strand", {"strand": strand, "name1": NEW})
	if not new:
		orders = frappe.get_all("Sub-strand", filters={"strand": strand}, pluck="order")
		new = (
			frappe.get_doc(
				{
					"doctype": "Sub-strand",
					"name1": NEW,
					"strand": strand,
					"order": max((order or 0 for order in orders), default=0) + 1,
					"active": 1,
					"description": scope_html(rows[0].get("scope")),
				}
			)
			.insert(ignore_permissions=True)
			.name
		)
	for outcome in outcomes:
		frappe.db.set_value("Learning Outcome", outcome, "sub_strand", new)
