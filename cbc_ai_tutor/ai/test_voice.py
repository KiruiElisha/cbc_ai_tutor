"""Mwalimu's natural voice: parts, audio the browser can play, and off until it is set up."""

import base64
import io
import unittest
import wave
from types import SimpleNamespace
from unittest.mock import patch

import frappe

from cbc_ai_tutor.ai import providers, voice

CONF = frappe._dict(key="k", model="m", voice="v")


def _reply(mime, data, ok=True):
	body = {"candidates": [{"content": {"parts": [{"inlineData": {"mimeType": mime, "data": data}}]}}]}
	return SimpleNamespace(ok=ok, status_code=200 if ok else 403, text="{}", json=lambda: body)


class TestVoice(unittest.TestCase):
	def test_first_part_is_short_and_no_words_are_lost(self):
		sentence = "A fraction is a part of a whole."
		html = f"<p>{' '.join([sentence] * 40)}</p><ol><li>Cut it</li><li>Share it 😀</li></ol>"
		got = voice.parts(html)
		self.assertLessEqual(len(got[0]), voice.FIRST_PART)
		self.assertTrue(all(len(p) <= voice.NEXT_PARTS for p in got))
		self.assertEqual(" ".join(" ".join(got).split()), " ".join([sentence] * 40) + " Cut it Share it")

	def test_list_items_stay_on_their_own_lines(self):
		self.assertEqual(voice.parts("<ol><li>Cut it</li><li>Share it</li></ol>"), ["Cut it\nShare it"])

	def test_mp3_passes_through(self):
		with patch.object(voice.requests, "post", return_value=_reply("audio/mpeg", "QUJD")) as post:
			self.assertEqual(voice._gemini("Hi", "warm", CONF), {"audio": "QUJD", "mime": "audio/mpeg"})
		part = post.call_args.kwargs["json"]["contents"][0]["parts"][0]
		self.assertEqual(part, {"text": "Hi", "speechMetadata": {"style": "warm"}})

	def test_bare_samples_become_a_wav(self):
		data = base64.b64encode(b"\x00\x01" * 100).decode()
		got = voice._playable(data, "audio/L16;codec=pcm;rate=24000")
		self.assertEqual(got["mime"], "audio/wav")
		with wave.open(io.BytesIO(base64.b64decode(got["audio"]))) as f:
			self.assertEqual((f.getframerate(), f.getnframes()), (24000, 100))

	def test_a_rejected_key_is_unavailable(self):
		with (
			patch.object(voice.requests, "post", return_value=_reply("", "", ok=False)),
			patch.object(voice.frappe, "log_error"),
			self.assertRaises(providers.AIUnavailable),
		):
			voice._gemini("Hi", "warm", CONF)

	def test_off_without_a_key(self):
		with (
			patch.object(voice.common, "setting", return_value=1),
			patch.object(voice.common, "secret", return_value=""),
		):
			self.assertIsNone(voice.config())


if __name__ == "__main__":
	unittest.main()
