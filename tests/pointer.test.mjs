import test from 'node:test'
import assert from 'node:assert/strict'
import { Game } from '../src/game/table.ts'
import { pointerAim } from '../src/pointer.ts'

test('First bank 98.086° follow-up reaches full power from the cue or an offset grip', () => {
  const game = new Game()
  assert.ok(game.shoot(98.086, 1))
  for (let i = 0; i < 1200 && game.state === 'rolling'; i++) game.step()
  assert.equal(game.state, 'ready')
  // At 768 × 1024 the 1520-unit canvas spans 704 CSS pixels with 32px margins.
  const scaleX = 1520 / 704
  const cueX = 32 + (game.table.cue.position.x - 40) / scaleX
  for (const x of [cueX, cueX + 27]) {
    assert.ok(x * scaleX < 300)
    const drag = { x, y: 165, scaleX, scaleY: scaleX }
    assert.deepEqual(pointerAim(drag, 0, 165, 768, 1024), { power: 1, angle: 0 })
  }
})

test('each edge limits travel only along the pull direction', () => {
  for (const [x, y, dx, dy, angle] of [
    [101, 400, -100, 0, 0], [699, 400, 100, 0, 180],
    [400, 101, 0, -100, -90], [400, 699, 0, 100, 90],
    [101, 650, -100, 100, 45],
  ]) {
    const drag = { x, y, scaleX: 1, scaleY: 1 }
    assert.deepEqual(pointerAim(drag, x + dx, y + dy, 800, 800), { power: 1, angle })
    assert.equal(pointerAim(drag, x + dx / 2, y + dy / 2, 800, 800).power, .5)
    assert.equal(pointerAim(drag, x - dx, y - dy, 800, 800).power, Math.hypot(dx, dy) / 300)
  }
})

test('table scale, aim and cancellation survive a nearby edge', () => {
  const drag = { x: 31, y: 400, scaleX: 2, scaleY: 1 }
  const aim = (x, y) => pointerAim(drag, x, y, 800, 800)
  assert.equal(aim(31, 400).power, 0)
  assert.equal(aim(24, 400).power, 0)
  assert.equal(aim(23, 400).power, 8 / 30)
  assert.equal(aim(106, 400).power, .5)
  assert.equal(aim(181, 400).power, 1)
  assert.equal(aim(81, 500).angle, 135)
  assert.equal(aim(31, 400).power, 0)
})
