import test from 'node:test'
import assert from 'node:assert/strict'
import Matter from 'matter-js'
import { Game, guide, impulse, pockets, post, radius, start, tick } from '../src/game/table.ts'

function trace(game, angle, power = 1) {
  assert.ok(game.shoot(angle, power))
  const events = []
  for (let i = 0; i < 1200 && game.state === 'rolling'; i++) {
    game.step()
    events.push(...game.contacts)
  }
  assert.notEqual(game.state, 'rolling', 'shot should settle in ten seconds')
  return events
}

test('full-power reference matches the guide and drops the eight in the lower right', () => {
  const game = new Game()
  const { cue, target } = game.table
  const line = guide(game, 42.086, 1)
  assert.deepEqual(cue.position, start)
  assert.deepEqual(target.position, { x: 1210, y: 632.3 })
  assert.equal(game.remaining, 3)
  assert.equal(tick, 1000 / 120)
  assert.ok(Math.abs(line.bank.x - 702.9) < 5)
  assert.ok(Math.abs(line.bank.y - 211) < 1)
  assert.ok(line.end.x < 950 && line.end.y > 400)
  assert.ok(game.shoot(42.086, 1))
  assert.ok(Math.abs(cue.speed - 14) < 1e-9)
  assert.ok(Math.abs(cue.velocity.y - impulse(42.086, 1).y) < 1e-9)
  const events = []
  let reachedEnd = false
  for (let i = 0; i < 600; i++) {
    game.step()
    if (game.contacts.includes('rail')) assert.deepEqual(cue.position, line.bank)
    if (!reachedEnd && cue.position.x >= line.end.x) {
      assert.deepEqual(cue.position, line.end)
      reachedEnd = true
    }
    events.push(...game.contacts)
  }
  assert.ok(reachedEnd)
  assert.deepEqual(events, ['rail', 'eight', 'bounty'])
  assert.ok(Math.hypot(target.position.x - 1480, target.position.y - 864) < 42)
  assert.equal(game.state, 'won')
  assert.equal(game.remaining, 2)
  assert.equal(game.shoot(0, 1), false)
})

test('mirror shot misses and leaves the eight at rest for the next shot', () => {
  const game = new Game()
  assert.deepEqual(trace(game, 40.636), ['rail', 'eight', 'rail'])
  assert.equal(game.state, 'ready')
  assert.equal(game.table.cue.speed, 0)
  assert.equal(game.table.target.speed, 0)
  assert.notEqual(game.table.target.position.x, 1210)
})

test('grazing the top cushion preserves forward travel and stays on the bed', () => {
  const game = new Game({ x: 300, y: 220 })
  game.shoot(5, 1)
  const events = []
  for (let i = 0; i < 40; i++) {
    game.step()
    events.push(...game.contacts)
    assert.ok(game.table.cue.position.y >= 184 + radius - 1)
  }
  assert.deepEqual(events, ['rail'])
  assert.ok(game.table.cue.velocity.x > 12 && game.table.cue.velocity.y > 0)
})

test('all six tagged sensors accept a cue through the jaws', () => {
  assert.equal(pockets.length, 6)
  for (const { x, y } of pockets) {
    const dx = Math.sign(x - 800) * 100
    const dy = Math.sign(y - 524) * 100
    const game = new Game({ x: x - dx, y: y - dy })
    const sensors = game.table.engine.world.bodies.filter(body => body.isSensor && body.label === 'pocket')
    assert.equal(sensors.length, 6)
    assert.deepEqual(trace(game, Math.atan2(-dy, dx) * 180 / Math.PI), ['scratch'])
    assert.deepEqual(game.table.cue.position, start)
    assert.equal(game.remaining, 2)
  }
})

test('guide stops at a jaw, the post, a ball or the end of a weak shot', () => {
  const game = new Game()
  const direct = guide(game, -9, 1)
  assert.equal(direct.bank, undefined)
  assert.ok(Math.abs(Math.hypot(direct.end.x - post.x, direct.end.y - post.y) - post.radius - radius) < 1)
  assert.equal(trace(game, -9)[0], 'post')
  const jaw = guide(new Game(), 38.086, 1)
  assert.equal(jaw.bank, undefined)
  assert.ok(jaw.end.x < 760)
  assert.deepEqual(trace(new Game(), 38.086), ['jaw', 'scratch'])
  const ball = guide(new Game(start, { x: 600, y: 490 }), 0, 1)
  assert.ok(ball.end.x < 550 && !ball.bank)
  assert.ok(guide(new Game(), 0, .15).end.x < 440)
})

test('two scratches return the cue and a final bank wins before budget failure', () => {
  const game = new Game()
  for (let left = 2; left >= 1; left--) {
    assert.deepEqual(trace(game, 36.086), ['scratch'])
    assert.equal(game.remaining, left)
    assert.deepEqual(game.table.cue.position, start)
    assert.equal(game.table.cue.speed, 0)
  }
  assert.deepEqual(trace(game, 42.086), ['rail', 'eight', 'bounty'])
  assert.equal(game.remaining, 0)
  assert.equal(game.state, 'won')
})

test('settle waits for the cue after pocketing, then credits the target once', () => {
  const game = new Game()
  game.shoot(90, 1)
  Matter.Body.setPosition(game.table.target, pockets[0])
  game.step()
  assert.deepEqual(game.contacts, ['bounty'])
  assert.equal(game.state, 'rolling')
  for (let i = 0; i < 1000; i++) {
    game.step()
    assert.ok(!game.contacts.includes('bounty'))
  }
  assert.equal(game.state, 'won')
})

test('empty strokes cost nothing, three misses lock the table', () => {
  const game = new Game()
  for (const power of [0, -1, NaN, 1.1]) assert.equal(game.shoot(0, power), false)
  for (let i = 0; i < 3; i++) assert.deepEqual(trace(game, 0, .2), [])
  assert.equal(game.state, 'lost')
  assert.equal(game.remaining, 0)
  assert.equal(game.shoot(0, 1), false)
})

test('pause freezes the shot, re-entry is locked, retry replaces a rolling world', () => {
  const game = new Game()
  game.shoot(42.086, 1)
  game.step()
  const before = { ...game.table.cue.position }
  game.paused = true
  for (let i = 0; i < 300; i++) game.step()
  assert.deepEqual(game.table.cue.position, before)
  game.paused = false
  game.step()
  assert.notDeepEqual(game.table.cue.position, before)
  assert.equal(game.shoot(0, 1), false)
  assert.equal(game.remaining, 2)
  game.retry()
  assert.equal(game.remaining, 3)
  assert.deepEqual(game.table.cue.position, start)
  assert.equal(game.state, 'ready')
  assert.deepEqual(trace(game, 42.086), ['rail', 'eight', 'bounty'])
})

test('a second bank starts with the same settled centers and spin as its preview', () => {
  const game = new Game()
  trace(game, -9)
  const { cue } = game.table
  assert.notDeepEqual(cue.position, start)
  assert.equal(cue.angularSpeed, 0)
  const line = guide(game, 90, 1)
  assert.ok(line.bank)
  game.shoot(90, 1)
  for (let i = 0; i < 300; i++) {
    game.step()
    if (game.contacts.includes('rail')) {
      assert.deepEqual(cue.position, line.bank)
      return
    }
  }
  assert.fail('expected a second-shot bank')
})

for (const [mark, expected] of [
  [{ x: 394, y: 426 }, start],
  [start, { x: 394, y: 426 }],
  [{ x: 394, y: 450 }, { x: 394, y: 554 }],
  [{ x: 394, y: 440 }, { x: 394, y: 554 }],
  [{ x: 430, y: 458 }, { x: 394, y: 554 }],
]) {
  test(`scratch with eight at (${mark.x}, ${mark.y}) leaves a clear follow-up shot`, () => {
    const game = new Game({ x: 800, y: 320 }, mark)
    assert.deepEqual(trace(game, 90), ['scratch'])
    assert.equal(game.state, 'ready')
    const { cue, target } = game.table
    assert.deepEqual(cue.position, expected)
    assert.ok(Math.hypot(cue.position.x - mark.x, cue.position.y - mark.y) > 2 * radius)
    assert.deepEqual(target.position, mark)

    const line = guide(game, 0, .2)
    assert.deepEqual(cue.position, expected)
    assert.equal(game.remaining, 2)
    assert.deepEqual(trace(game, 0, .2), [])
    assert.deepEqual(game.table.cue.position, line.end)
    assert.deepEqual(game.table.target.position, mark)
    assert.equal(game.remaining, 1)
  })
}

test('a simultaneous scratch and bounty still credits the eight once', () => {
  const game = new Game(pockets[0], pockets[5])
  assert.deepEqual(trace(game, 0).sort(), ['bounty', 'scratch'])
  assert.equal(game.state, 'won')
  assert.equal(game.remaining, 2)
  game.retry()
  assert.equal(game.pocketed, false)
  assert.equal(game.scratched, false)
  assert.equal(game.remaining, 3)
})
