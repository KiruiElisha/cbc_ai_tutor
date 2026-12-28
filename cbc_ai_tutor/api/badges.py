"""Badges a learner chose to show their parent. The app works out which are earned (client/src/lib/badges.js)."""

from __future__ import annotations

import frappe

# id: (picture, name). The same ids as the app's.
BADGES = {
	"first-lesson": ("🌱", "First step"),
	"five-lessons": ("📗", "Bookworm"),
	"twenty-lessons": ("📚", "Library"),
	"fifty-lessons": ("🏛️", "Scholar"),
	"first-quiz": ("✏️", "Quiz taker"),
	"perfect": ("💯", "Perfect score"),
	"five-perfect": ("🏆", "Champion"),
	"comeback": ("💪", "Comeback"),
	"streak-3": ("🔥", "On fire"),
	"streak-7": ("🌟", "Week star"),
	"streak-30": ("🦁", "Simba"),
	"explorer": ("🧭", "Explorer"),
	"area-done": ("🎓", "Area master"),
}


def share(student: str, badge: str, at) -> str:
	"""Kept once per learner and badge, however often it is sent."""
	name = frappe.db.get_value("CBC Learner Badge", {"student": student, "badge": badge})
	if name:
		return name
	doc = frappe.get_doc(
		{"doctype": "CBC Learner Badge", "student": student, "badge": badge, "shared_on": at}
	)
	return doc.insert(ignore_permissions=True).name


def shared(student: str, limit: int = 20) -> list[dict]:
	rows = frappe.get_all(
		"CBC Learner Badge",
		filters={"student": student},
		fields=["badge", "shared_on"],
		order_by="shared_on desc",
		limit_page_length=limit,
	)
	return [
		{"id": r.badge, "icon": BADGES[r.badge][0], "name": BADGES[r.badge][1], "date": str(r.shared_on)}
		for r in rows
		if r.badge in BADGES
	]
