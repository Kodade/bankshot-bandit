import { challenges, cushions, shots, type Challenge, type Game } from './table.ts'

type Best = { score: number, used: number }
type Store = Pick<Storage, 'getItem' | 'setItem' | 'key' | 'length'>
const key = (name: Challenge) => 'bankshot-bandit:' + name

const resultKey = (name: Challenge, result: Best) => key(name) + ':' + result.score + ':' + result.used

function better(a: Best, b?: Best) {
  return !b || a.score > b.score || (a.score === b.score && a.used < b.used)
}

function validResult(name: Challenge, { score, used }: Best) {
  if (!Number.isSafeInteger(score) || !Number.isInteger(used) || used < 1 || used > shots) return false
  function matches(base: number, scoringShots: number) {
    const banks = (score - base) / 25
    return used >= scoringShots && Number.isInteger(banks) && banks >= 0 && banks <= cushions.length * scoringShots
  }
  if (name !== 'Trick shots') return matches(100, 1)

  // Both barrels fire together once, possibly on a miss. Only a single scoring shot earns the chain.
  return [0, 20].some(barrels => matches(250 + barrels, 1) || matches(200 + barrels, 2))
}

// Keep independent records so an unreadable table can't block the other saves.
export class Circuit {
  private records = new Map<Challenge, Best>()
  private store: () => Store
  readonly unsaved = new Set<Challenge>()

  constructor(store: () => Store) {
    this.store = store
    this.refresh()
  }

  refresh() {
    for (const name of challenges) this.read(name, key(name))
    try {
      const store = this.store()
      for (let i = 0; i < store.length; i++) {
        const id = store.key(i)
        if (!id) continue
        const name = challenges.find(name => id.startsWith(key(name) + ':'))
        if (name) this.read(name, id)
      }
    } catch {
      for (const name of challenges) this.unsaved.add(name)
    }
  }

  private read(name: Challenge, id: string) {
    try {
      const raw = this.store().getItem(id)
      if (raw === null) return
      const data = JSON.parse(raw)
      if (data?.version !== 1 || Object.keys(data).length !== 3 ||
          !validResult(name, data) || (id !== key(name) && id !== resultKey(name, data))) {
        this.unsaved.add(name)
        return
      }
      const { score, used } = data
      const result = { score, used }
      if (better(result, this.best(name))) this.records.set(name, result)
    } catch {
      this.unsaved.add(name)
    }
  }

  best(name: Challenge) { return this.records.get(name) }

  // A saved clear is also the unlock, so a partial write can't split the two.
  open(name: Challenge) {
    if (name === 'Iron Horse') return this.records.has('Silver Bell') || this.records.has(name)
    if (name === 'Silver Bell') return this.records.size > 0
    return true
  }

  finish(game: Game) {
    const name = game.challenge
    if (game.state !== 'won' || !this.open(name)) return
    this.refresh()
    const result = { score: game.score, used: shots - game.remaining }
    if (!better(result, this.best(name))) return
    this.records.set(name, result)
    if (this.unsaved.has(name)) return
    try {
      // Tabs can see stale snapshots. Different rankings never share a write target.
      const id = resultKey(name, result)
      this.read(name, id)
      if (!this.unsaved.has(name)) this.store().setItem(id, JSON.stringify({ version: 1, ...result }))
    } catch {
      this.unsaved.add(name)
    }
  }
}
