import { test } from 'node:test'
import assert from 'node:assert/strict'
import { bestVoice, looksSwahili, pieces, speechText } from './voice.js'

test('lists and headings stay apart, so there is a pause between them', () => {
  assert.equal(speechText('## Fractions\n\n1. Cut it\n2. Share it\n- **Eat** it 😀\n\n---\n\n**3.** Stop'), 'Fractions\n1: Cut it\n2: Share it\nEat it\n3: Stop')
})

test('sums are read in words', () => {
  assert.equal(speechText('2 x 5 = 10', false), '2 times 5 equals 10')
  assert.equal(speechText('3/4 + 1/2 is 125%', false), '3 over 4 plus 1 over 2 is 125 percent')
  assert.equal(speechText('KES 50 - ages 9-10', false), 'shillings 50 - ages 9-10')
  assert.equal(speechText('2 x 5 = 10', true), '2 mara 5 ni sawa na 10')
})

test('one sentence at a time, longer pauses between paragraphs', () => {
  const got = pieces('Pi is 3.14 today. Ask Mr. Otieno.\nNext line')
  assert.deepEqual(got.map((p) => [p.text, p.first]), [['Pi is 3.14 today.', 0], ['Ask Mr. Otieno.', 4], ['Next line', 7]])
  assert.ok(got[1].pause > got[0].pause)
})

test('a step is read with its number, and a sentence may end in one', () => {
  assert.deepEqual(pieces('1: Cut it. It is 4. Good').map((p) => p.text), ['1: Cut it.', 'It is 4.', 'Good'])
})

test('pieces keep every word in order, and none is too long for Chrome', () => {
  const text = 'word '.repeat(300).trim()
  const got = pieces(text)
  assert.equal(got.map((p) => p.text).join(' '), text)
  assert.ok(got.every((p) => p.text.length < 220))
  for (const p of got) assert.equal(text.split(' ').slice(p.first, p.first + p.text.split(' ').length).join(' '), p.text)
})

test('natural voices and near accents first', () => {
  const v = (name, lang) => ({ name, lang, voiceURI: name })
  const list = [v('eSpeak English', 'en-KE'), v('Google UK English', 'en-GB'), v('Asilia Natural', 'en-KE'), v('US', 'en_US')]
  assert.equal(bestVoice(list, 'en-KE').name, 'Asilia Natural')
  assert.equal(bestVoice(list.slice(0, 2), 'en-KE').name, 'Google UK English')
  assert.equal(bestVoice(list, 'sw-KE'), null)
  assert.ok(looksSwahili('Habari ya leo, jibu ni 4'))
})
