import test from 'node:test'
import assert from 'node:assert/strict'
import { Game, reach, radius } from '../src/game/table.ts'
import { renderer } from '../src/render.ts'

test('reduced motion keeps the guide and moving balls but skips the stroke and blast flash', t => {
  const calls = []
  const context = new Proxy({}, {
    get: (_, method) => (...args) => {
      calls.push([method, ...args])
      return { addColorStop() {} }
    },
  })
  const canvas = { getContext: () => context }
  globalThis.document = { createElement: () => canvas }
  t.after(() => { delete globalThis.document })
  const draw = renderer(canvas)
  const game = new Game()
  game.retry('Trick shots')
  function frame(reduce, stroke = 0) {
    calls.length = 0
    draw(game, 42.086, 1, stroke, reduce)
    return calls.filter(([method]) => method === 'arc' || method === 'rotate')
  }

  const guide = frame(true)
  assert.deepEqual(guide, frame(false))
  assert.ok(guide.some(([, , , r]) => r === reach))
  game.shoot(42.086, 1)
  assert.ok(frame(false, 1).some(([method]) => method === 'rotate'))
  assert.ok(!frame(true, 1).some(([method]) => method === 'rotate'))

  for (let i = 0; i < 1200 && !game.flashTicks; i++) game.step()
  assert.ok(game.flashTicks)
  const normal = frame(false)
  const reduced = frame(true)
  assert.ok(normal.some(([, , , r]) => r === reach))
  assert.ok(!reduced.some(([, , , r]) => r === reach))
  const balls = calls => calls.filter(([, , , r]) => r === radius)
  assert.ok(balls(reduced).length)
  assert.deepEqual(balls(reduced), balls(normal))
  for (let i = 0; i < 1200 && game.state === 'rolling'; i++) game.step()
  assert.equal(game.score, 295)
})
