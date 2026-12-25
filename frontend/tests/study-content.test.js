import test from 'node:test'
import assert from 'node:assert/strict'
import { buildAptitudeBank } from '../src/data/aptitudeBank.js'
import { studyNotes } from '../src/data/studyNotes.js'

test('each practice category has 1000 distinct questions and valid choices', () => {
  const bank = buildAptitudeBank()
  for (const category of ['quantitative', 'reasoning', 'verbal']) {
    const questions = bank.filter(q => q.category === category)
    assert.equal(questions.length, 1000)
    assert.equal(new Set(questions.map(q => q.id)).size, 1000)
    assert.equal(new Set(questions.map(q => q.question)).size, 1000)
    assert.deepEqual(new Set(questions.map(q => q.level)), new Set(['Beginner', 'Intermediate', 'Advanced', 'Challenge']))
    for (const q of questions) {
      assert.equal(new Set(q.options).size, 4)
      assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4)
      assert.ok(q.explanation)
    }
  }
})

test('every subject has study chapters with examples and review answers', () => {
  for (const subject of studyNotes) {
    assert.ok(subject.chapters.length >= 5, subject.id)
    for (const chapter of subject.chapters) {
      for (const field of ['title', 'explanation', 'example', 'question', 'answer']) assert.ok(chapter[field], subject.id + ': ' + field)
    }
  }
})
