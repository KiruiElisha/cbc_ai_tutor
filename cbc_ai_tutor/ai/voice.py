"""Mwalimu's natural voice: an answer as speech from Google's Gemini text-to-speech.

Off until CBC Settings has a key for it; the app then reads with the device's own voice, as it
also does offline or when this fails. An answer is spoken in parts, a short one first, so the
learner hears something quickly, and each part is kept for a week because the same shared answer
is read to many learners.
"""

from __future__ import annotations

import base64
import binascii
import hashlib
import io
import re
import wave

import frappe
import requests
from frappe import _
from frappe.utils import cint, cstr, strip_html

from cbc_ai_tutor.ai import providers
from cbc_ai_tutor.api import common

MODEL = "gemini-3.8-flash-tts"
VOICE = "Sulafat"
FIRST_PART = 220
NEXT_PARTS = 600
CACHE_KEY = "cbc_tutor_voice:"
CACHE_SECONDS = 7 * 86400
TIMEOUT = 30
# Speech stays clear at this rate, and a minute costs a learner about 240 KB of data.
BIT_RATE = 32000

STYLE = (
	"A warm, patient Kenyan primary school teacher talking to one {grade} child sitting beside them, "
	"with a natural Kenyan accent. Unhurried and clear, with a short pause after each sentence and "
	"a longer one between steps. Friendly and encouraging, as in conversation, never like an announcer."
)

_BLOCK_END = re.compile(r"</(?:p|li|h[1-6]|tr|div|blockquote)>|<br\s*/?>", re.I)
_SENTENCE = re.compile(r"(?<=[.!?…])\s+")
_EMOJI = re.compile("[\U0001f000-\U0001faff\u2600-\u27bf\u200d\ufe0f]")


def config() -> frappe._dict | None:
	"""The voice from CBC Settings, or None when it is off or has no key."""
	if not cint(common.setting("voice_enabled", 0)):
		return None
	key = common.secret("voice_api_key")
	if not key:
		return None
	return frappe._dict(
		key=key,
		model=cstr(common.setting("voice_model", MODEL)).strip() or MODEL,
		voice=cstr(common.setting("voice_name", VOICE)).strip() or VOICE,
	)


def parts(html: str) -> list[str]:
	"""An answer's words in parts to speak: whole sentences, the first part short."""
	text = strip_html(_BLOCK_END.sub("\n", cstr(html)))
	out: list[str] = []
	current = ""
	for line in _EMOJI.sub("", text).split("\n"):
		line = " ".join(line.split())
		if not line:
			continue
		for i, sentence in enumerate(_SENTENCE.split(line)):
			limit = NEXT_PARTS if out else FIRST_PART
			if current and len(current) + len(sentence) > limit:
				out.append(current)
				current = sentence
			else:
				current += ("" if not current else " " if i else "\n") + sentence
	if current:
		out.append(current)
	return out


def speech(text: str, grade: str | None, conf: frappe._dict) -> dict:
	"""`text` spoken: {"audio": base64, "mime": ...}, from the cache when it was said before."""
	raw = "|".join((conf.model, conf.voice, cstr(grade), text))
	key = CACHE_KEY + hashlib.sha256(raw.encode()).hexdigest()
	kept = frappe.cache.get_value(key)
	if kept:
		return kept
	said = _gemini(text, STYLE.format(grade=grade or "primary school"), conf)
	frappe.cache.set_value(key, said, expires_in_sec=CACHE_SECONDS)
	return said


def _gemini(text: str, style: str, conf: frappe._dict) -> dict:
	body = {
		"contents": [{"role": "user", "parts": [{"text": text, "speechMetadata": {"style": style}}]}],
		"generationConfig": {
			"responseModalities": ["AUDIO"],
			"responseFormat": {"audio": {"mimeType": "AUDIO_MP3", "bitRate": BIT_RATE}},
			"speechConfig": {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": conf.voice}}},
		},
	}
	try:
		response = requests.post(
			providers.GEMINI_URL.format(model=conf.model),
			json=body,
			headers={"x-goog-api-key": conf.key},
			timeout=TIMEOUT,
		)
	except requests.RequestException:
		frappe.log_error(title="Mwalimu's voice is unreachable")
		raise providers.AIUnavailable(_("Mwalimu's voice can't be reached right now."))
	if not response.ok:
		frappe.log_error(
			title=f"Mwalimu's voice returned {response.status_code}", message=response.text[:2000]
		)
		raise providers.AIUnavailable(_("Mwalimu's voice is not working right now."))
	for candidate in response.json().get("candidates") or []:
		for part in (candidate.get("content") or {}).get("parts") or []:
			blob = part.get("inlineData") or {}
			if blob.get("data"):
				return _playable(blob["data"], cstr(blob.get("mimeType")))
	frappe.log_error(title="Mwalimu's voice sent no audio", message=response.text[:2000])
	raise providers.AIUnavailable(_("Mwalimu's voice is not working right now."))


def _playable(data: str, mime: str) -> dict:
	"""Browsers play MP3, Ogg and WAV as they come; bare samples need a WAV header first."""
	kind = mime.lower().split(";")[0]
	if kind not in ("audio/l16", "audio/pcm"):
		return {"audio": data, "mime": kind or "audio/mpeg"}
	rate = re.search(r"rate=(\d+)", mime)
	try:
		samples = base64.b64decode(data)
	except binascii.Error:
		raise providers.AIUnavailable(_("Mwalimu's voice is not working right now."))
	out = io.BytesIO()
	with wave.open(out, "wb") as f:
		f.setnchannels(1)
		f.setsampwidth(2)
		f.setframerate(int(rate.group(1)) if rate else 24000)
		f.writeframes(samples)
	return {"audio": base64.b64encode(out.getvalue()).decode(), "mime": "audio/wav"}


@frappe.whitelist()
def check() -> dict:
	"""CBC Settings' "Hear Mwalimu" button: a short sample in the voice as saved."""
	frappe.only_for("System Manager")
	conf = config()
	if not conf:
		frappe.throw(_("Switch on the natural voice, add its API key and save first."))
	return speech(
		"Hujambo! I'm Mwalimu. Let us cut a chapati into four equal pieces. Each piece is one quarter.",
		"Grade 4",
		conf,
	)
