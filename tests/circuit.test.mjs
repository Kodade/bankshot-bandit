import test from 'node:test'
import assert from 'node:assert/strict'
import { Circuit } from '../src/game/circuit.ts'
import { Game, guide } from '../src/game/table.ts'

function shoot(game, angle, power = 1) {
  const line = guide(game, angle, power)
  assert.ok(game.shoot(angle, power))
  const events = []
  const cue = game.table.cue
  let sawEnd = false
  for (let i = 0; i < 1200 && game.state === 'rolling'; i++) {
    game.step()
    if (!events.length && game.contacts[0] === 'rail') assert.deepEqual(cue.position, line.bank)
    if (cue.position.x === line.end.x && cue.position.y === line.end.y) sawEnd = true
    events.push(...game.contacts)
  }
  assert.notEqual(game.state, 'rolling')
  return { events, sawEnd }
}

for (const [name, angle, mass, bankY] of [
  ['Silver Bell', 315.086, .5, 837], ['Iron Horse', 43.086, 2, 211],
]) {
  test(name + ' guide, bank, specialty eight and reset', () => {
    const game = new Game(undefined, undefined, name)
    const { cue, target } = game.table
    assert.equal(target.mass, cue.mass * mass)
    const line = guide(game, angle, 1)
    assert.ok(Math.abs(line.bank.y - bankY) < 1)
    assert.deepEqual(shoot(game, angle), { events: ['rail', 'eight', 'bounty'], sawEnd: true })
    assert.equal(game.state, 'won')
    assert.equal(game.score, 125)
    game.retry()
    assert.deepEqual(guide(game, angle, 1), line)
    assert.equal(game.score, 0)
    assert.equal(game.remaining, 3)
  })

  test(name + ' obstacle cuts off chalk and blocks the direct shot', () => {
    const game = new Game(undefined, undefined, name)
    const line = guide(game, 0, 1)
    assert.equal(line.bank, undefined)
    game.shoot(0, 1)
    for (let i = 0; i < 100 && !game.contacts.length; i++) game.step()
    assert.deepEqual(game.contacts, ['post'])
    assert.deepEqual(game.table.cue.position, line.end)
  })
}

test('silver clears at 90% but iron falls short and keeps its mass on follow-up', () => {
  const game = new Game(undefined, undefined, 'Silver Bell')
  shoot(game, 315.086, .9)
  assert.equal(game.state, 'won')
  game.retry('Iron Horse')
  assert.deepEqual(shoot(game, 43.086, .9).events, ['rail', 'eight'])
  assert.equal(game.state, 'ready')
  for (const { table } of [game, game.probe()]) assert.equal(table.target.mass, table.cue.mass * 2)
})

function memory() {
  const data = new Map()
  return {
    data, get length() { return data.size }, key: i => [...data.keys()][i] ?? null,
    getItem: key => data.get(key) ?? null, setItem: (key, raw) => data.set(key, raw),
  }
}

function win(name = 'First bank') {
  const game = new Game(undefined, undefined, name)
  shoot(game, name === 'Silver Bell' ? 315.086 : name === 'Iron Horse' ? 43.086 : 42.086)
  assert.equal(game.state, 'won')
  return game
}

for (const name of ['First bank', 'Trick shots']) {
  test(name + ' opens the circuit, each clear survives reload', () => {
    const store = memory()
    const load = () => new Circuit(() => store)
    const circuit = load()
    assert.ok(circuit.open('First bank') && circuit.open('Trick shots'))
    assert.ok(!circuit.open('Silver Bell') && !circuit.open('Iron Horse'))
    circuit.finish(win('Iron Horse'))
    const game = new Game()
    circuit.finish(game)
    for (let i = 0; i < 3; i++) {
      shoot(game, 0, .1)
      circuit.finish(game)
    }
    assert.equal(game.state, 'lost')
    assert.equal(store.data.size, 0)
    circuit.finish(win(name))
    assert.ok(load().open('Silver Bell') && !load().open('Iron Horse'))
    load().finish(win('Silver Bell'))
    assert.ok(load().open('Iron Horse'))
    load().finish(win('Iron Horse'))
    assert.deepEqual(load().best('Iron Horse'), { score: 125, used: 1 })
    assert.equal(store.data.size, 3)
  })
}

test('rank clears by points then fewer shots, including another tab’s newer best', () => {
  const store = memory()
  const load = () => new Circuit(() => store)
  const old = load()
  const game = new Game(undefined, undefined, 'Trick shots')
  shoot(game, 25.086)
  shoot(game, 29.086)
  old.finish(game)
  assert.deepEqual(load().best('Trick shots'), { score: 270, used: 2 })
  game.retry()
  shoot(game, 36.086)
  shoot(game, 42.086)
  old.finish(game)
  assert.deepEqual(load().best('Trick shots'), { score: 295, used: 2 })
  load().finish(win('Trick shots'))
  old.finish(game)
  assert.deepEqual(load().best('Trick shots'), { score: 295, used: 1 })
})

const trickKey = 'bankshot-bandit:Trick shots'

test('Trick shots accepts chains after misses and up to six banks per scoring shot', () => {
  const store = memory()
  for (const [score, used] of [
    [250, 1], [295, 1], [295, 3], [400, 1], [420, 1],
    [200, 3], [220, 2], [270, 2], [500, 2], [520, 2],
  ]) {
    store.setItem(trickKey, JSON.stringify({ version: 1, score, used }))
    const circuit = new Circuit(() => store)
    assert.deepEqual(circuit.best('Trick shots'), { score, used })
    assert.ok(circuit.open('Silver Bell') && !circuit.unsaved.has('Trick shots'))
  }
})

test('impossible Trick shots saves cannot unlock or hide a session best', () => {
  const game = win('Trick shots')
  for (const [score, used] of [
    [200, 1], [205, 1], [220, 1], [245, 1], [260, 1], [425, 1], [520, 1],
    [205, 2], [210, 2], [240, 2], [525, 3], [540, 3], [295, 1.5],
  ]) {
    const store = memory()
    const raw = JSON.stringify({ version: 1, score, used })
    store.setItem(trickKey, raw)
    const circuit = new Circuit(() => store)
    assert.equal(circuit.best('Trick shots'), undefined, raw)
    assert.ok(!circuit.open('Silver Bell'))
    circuit.finish(game)
    assert.deepEqual(circuit.best('Trick shots'), { score: 295, used: 1 })
    assert.ok(circuit.open('Silver Bell') && circuit.unsaved.has('Trick shots'))
    assert.equal(store.getItem(trickKey), raw)
    assert.ok(!new Circuit(() => store).open('Silver Bell'))
  }
})

test('recheck for damaged or unknown saves introduced after load before writing', () => {
  const game = win('Trick shots')
  for (const raw of ['{', '{"version":1,"score":205,"used":1}', '{"version":1,"score":520,"used":1}',
    '{"version":2,"score":270,"used":2}', '{"version":1,"score":270,"used":2,"extra":true}']) {
    const store = memory()
    const circuit = new Circuit(() => store)
    store.setItem(trickKey, raw)
    circuit.finish(game)
    assert.equal(store.getItem(trickKey), raw)
    assert.ok(circuit.unsaved.has('Trick shots'))
    assert.deepEqual(circuit.best('Trick shots'), { score: 295, used: 1 })
  }
})

const firstKey = 'bankshot-bandit:First bank'
for (const raw of ['{"version":1,"score":9999,"used":1}', '', '{', 'null', '{"version":0,"score":125,"used":1}',
  '{"version":2,"score":125,"used":1}', '{"version":1,"score":125,"used":1,"extra":true}',
  '{"version":1,"score":125,"used":4}', '{"version":1,"score":"125","used":1}']) {
  test('preserve unrecognized save ' + JSON.stringify(raw), () => {
    const store = memory()
    store.setItem(firstKey, raw)
    const circuit = new Circuit(() => store)
    assert.ok(!circuit.open('Silver Bell'))
    circuit.finish(win())
    assert.ok(circuit.open('Silver Bell') && circuit.unsaved.has('First bank'))
    assert.equal(store.getItem(firstKey), raw)
    circuit.finish(win('Silver Bell'))
    assert.ok(new Circuit(() => store).open('Iron Horse'))
  })
}

test('storage access, read and quota failures retain session progress', () => {
  const fail = () => { throw new Error('unavailable') }
  for (const store of [fail, () => ({ getItem: fail }), () => ({ getItem: () => null, setItem: fail })]) {
    const circuit = new Circuit(store)
    circuit.finish(win())
    assert.ok(circuit.unsaved.has('First bank'))
    assert.ok(circuit.open('Silver Bell'))
    assert.deepEqual(circuit.best('First bank'), { score: 125, used: 1 })
  }
})

test('a failed upgrade keeps the old disk record and a better session result', () => {
  const store = memory()
  store.setItem(firstKey, JSON.stringify({ version: 1, score: 125, used: 3 }))
  store.setItem = () => { throw new Error('quota') }
  const circuit = new Circuit(() => store)
  circuit.finish(win())
  assert.equal(circuit.best('First bank').used, 1)
  assert.equal(new Circuit(() => store).best('First bank').used, 3)
})

test('concurrent tabs with stale reads retain the best in either write order, including ties', () => {
  for (const [first, second] of [[25.086, 29.086], [36.086, 42.086]]) {
    for (const winnerFirst of [true, false]) {
      const store = memory()
      const pending = []
      const write = store.setItem
      store.setItem = (id, raw) => pending.push(() => write(id, raw))
      const slow = new Circuit(() => store)
      const fast = new Circuit(() => store)
      const game = new Game(undefined, undefined, 'Trick shots')
      shoot(game, first)
      shoot(game, second)
      slow.finish(game)
      fast.finish(win('Trick shots'))
      assert.equal(pending.length, 2)
      if (winnerFirst) pending.reverse()
      for (const commit of pending) commit()
      const best = { score: 295, used: 1 }
      assert.deepEqual(new Circuit(() => store).best('Trick shots'), best)
      slow.refresh()
      assert.deepEqual(slow.best('Trick shots'), best)
    }
  }
})

test('preserve mismatched and unsupported ranked records', () => {
  for (const raw of ['{', '{"version":1,"score":270,"used":2}', '{"version":2,"score":295,"used":1}']) {
    const store = memory()
    const id = trickKey + ':295:1'
    store.setItem(id, raw)
    const circuit = new Circuit(() => store)
    assert.ok(!circuit.open('Silver Bell'))
    circuit.finish(win('Trick shots'))
    assert.ok(circuit.unsaved.has('Trick shots'))
    assert.equal(store.getItem(id), raw)
  }
})

test('refresh opens each new stop without reloading or writing back', () => {
  const store = memory()
  const other = new Circuit(() => store)
  const player = new Circuit(() => store)
  player.finish(win())
  other.refresh()
  assert.ok(other.open('Silver Bell') && !other.open('Iron Horse'))
  player.finish(win('Silver Bell'))
  store.setItem = assert.fail
  other.refresh()
  assert.ok(other.open('Iron Horse'))
  assert.equal(other.best('Silver Bell').score, 125)
})

test('a better clear leaves the original save intact and repeat wins add no keys', () => {
  const store = memory()
  const raw = JSON.stringify({ version: 1, score: 125, used: 3 })
  store.setItem(firstKey, raw)
  const circuit = new Circuit(() => store)
  assert.equal(circuit.best('First bank').used, 3)
  circuit.finish(win())
  circuit.finish(win())
  assert.equal(store.getItem(firstKey), raw)
  assert.equal(store.data.size, 2)
  assert.equal(new Circuit(() => store).best('First bank').used, 1)
})
