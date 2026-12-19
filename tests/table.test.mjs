import test from 'node:test'
import assert from 'node:assert/strict'
import Matter from 'matter-js'
import { createTable, radius, topBank } from '../src/game/table.ts'

test('a symmetric bank meets the rail midway, one radius from the face', () => {
  assert.deepEqual(topBank({ x: 100, y: 100 }, { x: 500, y: 100 }), { x: 300, y: 30 + radius })
  assert.throws(() => topBank({ x: 40, y: 5 }, { x: 80, y: 90 }), RangeError)
})

test('the cue bounces back from the real cushion without gravity', () => {
  const { engine, cue } = createTable()
  Matter.Body.setVelocity(cue, { x: 0, y: -6 })
  for (let frame = 0; frame < 40; frame++) Matter.Engine.update(engine, 1000 / 60)
  assert.ok(cue.velocity.y > 0)
  assert.ok(cue.position.y > 30 + radius)
})
