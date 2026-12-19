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

function trick() {
  const game = new Game()
  game.retry('Trick shots')
  return game
}

test('a resting eight leaves the next Trick shots bank and barrel warning intact', () => {
  const game = trick()
  const first = 40.086 - 77
  assert.deepEqual(trace(game, first), ['rail', 'rail', 'eight', 'rail'])
  const angle = first + 11
  const line = guide(game, angle, 1)
  const { cue } = game.table
  const events = []
  assert.ok(game.shoot(angle, 1))
  for (let t = 1; t <= 1200 && game.state === 'rolling'; t++) {
    game.step()
    if (game.contacts.length) events.push([t, ...game.contacts])
    if (t === 40) {
      assert.deepEqual(line.bank, cue.position)
      assert.ok(line.bank.x > 1453)
    }
    if (t === 90) {
      assert.deepEqual(line.end, cue.position)
      const length = Math.hypot(line.end.x - line.bank.x, line.end.y - line.bank.y)
      assert.ok(length >= 300 && length < 307)
    }
    if (t === 102) assert.deepEqual(line.bursts, game.bursts)
  }
  assert.deepEqual(events.slice(0, 4), [[1, 'rail'], [40, 'rail'], [102, 'barrel', 'barrel'], [145, 'bounty']])
  assert.equal(game.state, 'ready')
  assert.deepEqual(game.last, { bounty: 100, bank: 25, chain: 0, barrel: 20, total: 145 })
})

for (const challenge of ['First bank', 'Trick shots']) {
  test(challenge + ' ignores a resting eight even on the tick of a real cue bank', () => {
    const game = new Game({ x: 400, y: 215 }, { x: 600, y: 210.8 }, challenge)
    const line = guide(game, 90, 1)
    game.shoot(90, 1)
    game.step()
    assert.deepEqual(game.contacts, ['rail', 'rail'])
    assert.deepEqual(line.bank, game.table.cue.position)
    assert.ok(line.end.y > 510)
  })

  test(challenge + ' distinguishes leaving a cushion from a shallow approach', () => {
    for (const angle of [-.1, 0, .1]) {
      const game = new Game({ x: 400, y: 210.8 }, undefined, challenge)
      const line = guide(game, angle, .2)
      const { cue } = game.table
      assert.equal(trace(game, angle, .2)[0], 'rail')
      if (angle > 0) assert.ok(line.bank && line.bank.x < 402)
      else assert.equal(line.bank, undefined)
      assert.deepEqual(line.end, cue.position)
    }
  })
}

test('a separating cue and eight do not stop the guide on the first tick', () => {
  const game = new Game(start, { x: 340.5, y: 490 })
  const line = guide(game, 89.9, .2)
  assert.deepEqual(trace(game, 89.9, .2), ['eight'])
  assert.deepEqual(line.end, game.table.cue.position)
})

test('simultaneous cue contact with a rail and eight ends the guide without a bank', () => {
  const game = new Game({ x: 400, y: 215 }, { x: 458, y: 211 })
  const line = guide(game, 45, 1)
  game.shoot(45, 1)
  game.step()
  assert.deepEqual(game.contacts.slice().sort(), ['eight', 'rail'])
  assert.equal(line.bank, undefined)
  assert.deepEqual(line.end, game.table.cue.position)
})

test('both ends of the barrel chain match the short guide and pay once at rest', () => {
  for (const angle of [42.086, 32.086]) {
    const game = trick()
    const line = guide(game, angle, 1)
    assert.ok(line.bank)
    assert.equal(line.bursts.length, 2)
    assert.equal(line.bursts[0].y, angle === 42.086 ? 600 : 380)
    assert.deepEqual(guide(game, angle, .2).bursts, [])
    assert.deepEqual(guide(game, 40.086, 1).bursts, [])
    assert.equal(game.table.barrels.length, 2)
    assert.equal(game.remaining, 3)
    assert.ok(game.shoot(angle, 1))
    let drops = 0
    let blasts = 0
    for (let i = 0; i < 1200 && game.state === 'rolling'; i++) {
      assert.equal(game.score, 0)
      assert.equal(game.claimed, 0)
      game.step()
      drops += game.contacts.filter(c => c === 'bounty').length
      blasts += game.contacts.filter(c => c === 'barrel').length
      if (game.contacts.includes('barrel')) {
        assert.deepEqual(game.bursts, line.bursts)
        assert.equal(game.table.barrels.length, 0)
        assert.ok(game.table.targets.every(b => Math.abs(b.speed - 12) < 1e-9))
      }
    }
    assert.equal(blasts, 2)
    assert.equal(drops, 2)
    assert.equal(game.state, 'won')
    for (let i = 0; i < 300; i++) game.step()
    assert.equal(game.claimed, 2)
    assert.equal(game.score, 295)
    assert.deepEqual(game.last, { bounty: 200, bank: 25, barrel: 20, chain: 50, total: 295 })
  }
})

test('only distinct approach cushions pay on a scoring stroke', () => {
  const first = new Game()
  trace(first, 42.086)
  assert.equal(first.score, 125)
  for (const [angle, bank, prefix] of [
    [40.086, 0, ['rail', 'rail', 'rail']],
    [32.286, 0, ['jaw', 'barrel']],
    [16.186, 25, ['rail', 'jaw', 'rail', 'eight']],
    [27.886, 50, ['rail', 'rail', 'barrel']],
  ]) {
    const game = trick()
    assert.deepEqual(trace(game, angle).slice(0, prefix.length), prefix)
    assert.equal(game.last.bank, bank)
    if (angle === 40.086) assert.equal(game.score, 0)
  }
})

test('two separate clears retain points and surviving bodies without a pocket chain', () => {
  const game = trick()
  assert.deepEqual(trace(game, 25.086), ['rail', 'eight', 'bounty'])
  assert.equal(game.state, 'ready')
  assert.equal(game.score, 125)
  assert.equal(game.claimed, 1)
  assert.equal(game.table.targets.length, 1)
  assert.equal(game.table.barrels.length, 2)
  const line = guide(game, 29.086, 1)
  assert.equal(game.score, 125)
  trace(game, 29.086)
  assert.equal(game.state, 'won')
  assert.equal(game.last.chain, 0)
  assert.equal(game.score, 270)
  assert.equal(game.remaining, 1)
  assert.ok(line.bank)
  assert.deepEqual(line.bursts, game.bursts)
})

test('spent barrels stay gone through a scratch and reset on retry', () => {
  const game = trick()
  trace(game, 23.286)
  assert.equal(game.table.barrels.length, 0)
  assert.equal(game.claimed, 1)
  assert.equal(game.score, 145)
  Matter.Body.setPosition(game.table.cue, pockets[0])
  assert.deepEqual(trace(game, 0), ['scratch'])
  assert.equal(game.table.barrels.length, 0)
  assert.equal(game.score, 145)
  assert.equal(game.last.total, 0)
  game.retry()
  assert.equal(game.score, 0)
  assert.equal(game.claimed, 0)
  assert.equal(game.table.targets.length, 2)
  assert.equal(game.table.barrels.length, 2)
})

test('pause freezes a live blast, retry discards all pending credit, last shot wins', () => {
  const game = trick()
  game.shoot(42.086, 1)
  for (let i = 0; i < 200 && !game.flashTicks; i++) game.step()
  assert.equal(game.flashTicks, 36)
  game.paused = true
  const before = game.table.targets.map(b => ({ ...b.position }))
  for (let i = 0; i < 300; i++) game.step()
  assert.deepEqual(game.table.targets.map(b => b.position), before)
  assert.equal(game.flashTicks, 36)
  game.retry()
  assert.equal(game.flashTicks, 0)
  assert.equal(game.paused, false)
  assert.deepEqual(game.bursts, [])
  for (let i = 0; i < 2; i++) assert.deepEqual(trace(game, 36.086), ['scratch'])
  trace(game, 42.086)
  assert.equal(game.remaining, 0)
  assert.equal(game.state, 'won')
  assert.equal(game.score, 295)
})

test('scratch returns clear of both eights and barrels when all old spots are blocked', () => {
  const game = trick()
  const { cue, targets, barrels } = game.table
  Matter.Body.setPosition(cue, { x: 800, y: 320 })
  Matter.Body.setPosition(targets[0], { x: 394, y: 450 })
  Matter.Body.setPosition(targets[1], { x: 394, y: 554 })
  Matter.Body.setPosition(barrels[0], { x: 394, y: 362 })
  assert.deepEqual(trace(game, 90), ['scratch'])
  const origin = game.table.cue.position
  assert.deepEqual(origin, { x: 394, y: 618 })
  for (const body of [...game.table.targets, ...game.table.barrels]) {
    assert.ok(Math.hypot(origin.x - body.position.x, origin.y - body.position.y) > radius + body.circleRadius)
  }
  const line = guide(game, 0, .2)
  assert.deepEqual(trace(game, 0, .2), [])
  assert.deepEqual(game.table.cue.position, line.end)
})

test('simultaneous contacts consume each barrel once, with one push per ball', () => {
  const game = trick()
  const { targets, barrels } = game.table
  for (const [i, target] of targets.entries()) {
    Matter.Body.setPosition(target, { x: barrels[i].position.x + 60, y: barrels[i].position.y })
  }
  const line = guide(game, 0, .1)
  assert.deepEqual(line.bursts, [])
  game.shoot(0, .1)
  game.step()
  assert.deepEqual(game.contacts, ['barrel', 'barrel'])
  assert.equal(game.table.barrels.length, 0)
  assert.ok(targets.every(b => Math.abs(b.speed - 12) < 1e-9))
  for (let i = 0; i < 1200 && game.state === 'rolling'; i++) {
    game.step()
    assert.ok(!game.contacts.includes('barrel'))
  }
  assert.equal(game.state, 'ready')
  assert.deepEqual(line.end, game.table.cue.position)
  assert.equal(game.score, 0)
})

test('both targets and a scratch on one tick settle exactly one chain', () => {
  const game = trick()
  const { cue, targets } = game.table
  Matter.Body.setPosition(cue, pockets[0])
  Matter.Body.setPosition(targets[0], pockets[2])
  Matter.Body.setPosition(targets[1], pockets[5])
  assert.deepEqual(trace(game, 0).sort(), ['bounty', 'bounty', 'scratch'])
  assert.equal(game.state, 'won')
  assert.equal(game.score, 250)
  assert.equal(game.claimed, 2)
  assert.deepEqual(game.table.cue.position, start)
})

test('a barrel outside blast reach survives and an overlapping ball gets one kick', () => {
  const game = trick()
  const { cue, barrels, targets } = game.table
  Matter.Body.setPosition(barrels[1], { x: 1080, y: 365 })
  Matter.Body.setPosition(cue, { x: 1010, y: 600 })
  Matter.Body.setPosition(targets[0], { x: 1080, y: 480 })
  game.shoot(0, 1)
  game.step()
  assert.deepEqual(game.contacts, ['barrel'])
  assert.equal(game.table.barrels.length, 1)
  assert.ok(Math.abs(targets[0].speed - 12) < 1e-9)
  assert.equal(targets[1].speed, 0)
})
