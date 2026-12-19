import Matter from 'matter-js'

const { Bodies, Body, Composite, Engine, Events, Vector } = Matter
export const tick = 1000 / 120
export const radius = 27
export const start = { x: 394, y: 490 }
export const post = { x: 840, y: 564, radius: 37 }
export const pockets = [184, 864].flatMap(y => [120, 800, 1480].map(x => ({ x, y })))
export const shots = 3
export const maxSpeed = 14
export type Point = Matter.Vector
export type Contact = 'rail' | 'jaw' | 'post' | 'eight' | 'scratch' | 'bounty' | 'barrel'

// Each cushion tapers away from the cloth at both jaws.
function cushion(x: number, y: number, length: number, dx: number, dy: number) {
  const at = (along: number, depth: number) => ({
    x: x + dx * along + dy * depth, y: y + dy * along - dx * depth,
  })
  return [at(0, 0), at(length, 0), at(length + 28, 32), at(-28, 32)]
}

export const cushions = [
  cushion(182, 184, 570, 1, 0), cushion(848, 184, 570, 1, 0),
  cushion(1418, 864, 570, -1, 0), cushion(752, 864, 570, -1, 0),
  cushion(120, 802, 556, 0, -1), cushion(1480, 246, 556, 0, 1),
]

function ball(label: string, position: Point) {
  return Bodies.circle(position.x, position.y, radius, {
    label, restitution: .95, friction: 0, frictionStatic: 0, frictionAir: .003,
  }, 64)
}

export const challenges = ['First bank', 'Trick shots', 'Silver Bell', 'Iron Horse'] as const
export type Challenge = typeof challenges[number]
type Obstacle = (Point & { radius: number }) | (Point & { width: number, height: number })
export const obstacles: Record<Challenge, Obstacle[]> = {
  'First bank': [post],
  'Trick shots': [post],
  'Silver Bell': [{ x: 695, y: 505, radius: 52 }, { x: 945, y: 520, radius: 52 }],
  'Iron Horse': [{ x: 735, y: 582, width: 56, height: 286 }],
}
function massRatio(challenge: Challenge) {
  return challenge === 'Silver Bell' ? .5 : challenge === 'Iron Horse' ? 2 : 1
}
export const barrelRadius = 38
export const reach = 234
type Rack = { marks: Point[], barrels: Point[] }
const racks: Record<Challenge, Rack> = {
  'First bank': { marks: [{ x: 1210, y: 632.3 }], barrels: [] },
  'Trick shots': {
    marks: [{ x: 1240, y: 705.6 }, { x: 1282, y: 291.8 }],
    barrels: [{ x: 1080, y: 600 }, { x: 1120, y: 380 }],
  },
  'Silver Bell': { marks: [{ x: 1040, y: 569 }], barrels: [] },
  'Iron Horse': { marks: [{ x: 1300, y: 733 }], barrels: [] },
}

function createTable(origin: Point, marks: Point[], kegs: Point[], challenge: Challenge) {
  const engine = Engine.create()
  engine.gravity.scale = 0
  const cue = ball('cue', origin)
  const targets = marks.map(mark => ball('eight', mark))
  for (const target of targets) Body.setMass(target, cue.mass * massRatio(challenge))
  const blocks = obstacles[challenge].map(block => {
    const options = { isStatic: true, label: 'post' }
    return 'radius' in block ? Bodies.circle(block.x, block.y, block.radius, options, 64)
      : Bodies.rectangle(block.x, block.y, block.width, block.height, options)
  })
  const barrels = kegs.map(({ x, y }) => Bodies.circle(x, y, barrelRadius,
    { label: 'barrel', isStatic: true, isSensor: true }, 64))
  const rails = cushions.map(vertices => {
    const { x, y } = Matter.Vertices.centre(vertices)
    return Bodies.fromVertices(x, y, [vertices.slice()], { isStatic: true, label: 'rail' })
  })
  const sensors = pockets.map(({ x, y }) =>
    Bodies.circle(x, y, 15, { isStatic: true, isSensor: true, label: 'pocket' }))
  Composite.add(engine.world, [
    ...rails, ...sensors, ...blocks,
    cue, ...targets, ...barrels,
  ])
  return { engine, cue, targets, barrels, get target() { return this.targets[0] } }
}

export function impulse(angle: number, power: number) {
  const radians = angle * Math.PI / 180
  return { x: Math.cos(radians) * maxSpeed * power, y: -Math.sin(radians) * maxSpeed * power }
}

type Table = ReturnType<typeof createTable>
const distance = (a: Point, b: Point) => Vector.magnitude(Vector.sub(a, b))

function scratchReturn({ targets, barrels }: Table) {
  // Search the clear head end in a fixed order, preserving the original three spots.
  for (const x of [start.x, 266, 522]) {
    for (const dy of [0, -64, 64, -128, 128, -192, 192]) {
      const spot = { x, y: start.y + dy }
      if ([...targets, ...barrels].every(body =>
        distance(spot, body.position) >= radius + body.circleRadius! + 1)) return spot
    }
  }
  throw new Error('No clear return spot')
}

function blankScore() {
  return { bounty: 0, bank: 0, chain: 0, barrel: 0, total: 0 }
}

export class Game {
  table: Table
  challenge: Challenge
  remaining = shots
  state: 'ready' | 'rolling' | 'won' | 'lost' = 'ready'
  paused = false
  scratched = false
  contacts: Contact[] = []
  cueContacts: Contact[] = []
  score = 0
  claimed = 0
  last = blankScore()
  bursts: Point[] = []
  flashTicks = 0
  private sunk = new Set<Matter.Body>()
  private banks = new Set<Matter.Body>()
  private struck = false
  private triggers = new Set<Matter.Body>()

  constructor(origin = start, mark?: Point, challenge: Challenge = 'First bank', rack = racks[challenge]) {
    this.challenge = challenge
    this.table = this.layout(origin, mark ? [mark] : rack.marks, rack.barrels)
  }

  get goal() { return racks[this.challenge].marks.length }
  get pocketed() { return this.table.targets.length === 0 }

  private layout(origin: Point, marks: Point[], barrels: Point[]) {
    const table = createTable(origin, marks, barrels, this.challenge)
    const { engine, cue } = table
    Events.on(engine, 'collisionStart', ({ pairs }) => {
      // A simultaneous target and rail contact is not a preceding bank.
      if (pairs.some(({ bodyA, bodyB }) => {
        const other = bodyA === cue ? bodyB : bodyB === cue ? bodyA : undefined
        return other?.label === 'barrel' || other?.label === 'eight'
      })) this.struck = true
      for (const { bodyA, bodyB, collision } of pairs) {
        const [moving, other] = bodyA.isStatic ? [bodyB, bodyA] : [bodyA, bodyB]
        if (other.label === 'pocket') {
          if (this.sunk.has(moving)) continue
          this.sunk.add(moving)
          if (moving === cue) this.scratched = true
          this.contacts.push(moving === cue ? 'scratch' : 'bounty')
        } else if (other.label === 'barrel') {
          if (moving === cue) this.cueContacts.push('barrel')
          this.triggers.add(other)
        } else {
          const { x, y } = collision.normal
          const rail = other.label === 'rail'
          const contact = rail ? (Math.abs(x * y) > .001 ? 'jaw' : 'rail') : (other.isStatic ? 'post' : 'eight')
          this.contacts.push(contact)
          if (bodyA !== cue && bodyB !== cue) continue
          // Rebuilding a settled layout can report resting or separating overlaps.
          // Keep even shallow approaches in the guide, but score only firm banks.
          const approach = Vector.dot(Vector.sub(bodyB.velocity, bodyA.velocity), collision.normal)
          if (approach > 0) this.cueContacts.push(contact)
          if (contact === 'rail' && !this.struck && approach > .1) this.banks.add(other)
        }
      }
    })
    return table
  }

  private clearShot() {
    this.scratched = this.struck = false
    this.cueContacts.length = this.contacts.length = this.bursts.length = 0
    this.flashTicks = 0
    this.sunk.clear()
    this.banks.clear()
    this.triggers.clear()
  }

  retry(challenge = this.challenge) {
    this.challenge = challenge
    const rack = racks[challenge]
    this.table = this.layout(start, rack.marks, rack.barrels)
    this.remaining = shots
    this.state = 'ready'
    this.paused = false
    this.claimed = this.score = 0
    this.last = blankScore()
    this.clearShot()
  }

  shoot(angle: number, power: number) {
    if (this.paused || this.state !== 'ready' || !(power > 0 && power <= 1) || !Number.isFinite(angle)) return false
    this.remaining--
    this.state = 'rolling'
    this.clearShot()
    Body.setVelocity(this.table.cue, impulse(angle, power))
    return true
  }

  private react() {
    const { barrels, targets, cue, engine } = this.table
    // Each barrel can enter the wave once. Process in rack order, independent of pair order.
    this.flashTicks = 36
    const wave = barrels.filter(body => this.triggers.has(body))
    for (const barrel of wave) {
      for (const next of barrels) {
        if (!wave.includes(next) && distance(barrel.position, next.position) <= reach) wave.push(next)
      }
      this.bursts.push(barrel.position)
      this.contacts.push('barrel')
      Composite.remove(engine.world, barrel)
    }
    this.table.barrels = barrels.filter(body => !wave.includes(body))
    this.triggers.clear()
    // Only the nearest blast pushes each ball. Overlapping circles never stack speed.
    for (const body of [cue, ...targets]) {
      if (this.sunk.has(body)) continue
      const nearest = wave.reduce((a, b) =>
        distance(a.position, body.position) <= distance(b.position, body.position) ? a : b)
      const offset = Vector.sub(body.position, nearest.position)
      if (Vector.magnitude(offset) <= reach) Body.setVelocity(body, Vector.mult(Vector.normalise(offset), 12))
    }
  }

  step() {
    this.cueContacts.length = this.contacts.length = 0
    if (this.state !== 'rolling' || this.paused) return
    const { engine, cue } = this.table
    if (this.flashTicks) this.flashTicks--
    Engine.update(engine, tick)
    if (this.contacts.includes('scratch')) Composite.remove(engine.world, cue)
    if (this.contacts.includes('bounty')) {
      this.table.targets = this.table.targets.filter(body => {
        if (!this.sunk.has(body)) return true
        Composite.remove(engine.world, body)
        return false
      })
    }
    if (this.triggers.size) this.react()
    const { targets, barrels } = this.table
    let rolling = false
    for (const body of [cue, ...targets]) {
      if (this.sunk.has(body)) continue
      if (body.speed < 10) Body.setSpeed(body, Math.max(0, body.speed - .036))
      if (body.speed > 0.01) rolling = true
      else Body.setVelocity(body, { x: 0, y: 0 })
    }
    if (rolling) return
    const count = this.sunk.size - Number(this.scratched)
    const bounty = count * 100
    const bank = count ? this.banks.size * 25 : 0
    const chain = count > 1 ? 50 : 0
    const barrel = count ? this.bursts.length * 10 : 0
    this.last = { bounty, bank, chain, barrel, total: bounty + bank + chain + barrel }
    this.score += this.last.total
    this.claimed += count
    const origin = this.scratched ? scratchReturn(this.table) : cue.position
    // Clear spin and cached impulses so the next guide and shot start identically.
    this.table = this.layout(origin, targets.map(b => b.position), barrels.map(b => b.position))
    this.state = this.pocketed ? 'won' : this.remaining ? 'ready' : 'lost'
  }

  probe() {
    const { cue, targets, barrels } = this.table
    return new Game(cue.position, undefined, this.challenge, {
      marks: targets.map(b => b.position), barrels: barrels.map(b => b.position),
    })
  }
}

// Continue probing past the short chalk line only to warn of a barrel strike.
export function guide(game: Game, angle: number, power: number) {
  const probe = game.probe()
  probe.shoot(angle, power)
  let bank: Point | undefined
  let end = Vector.clone(game.table.cue.position)
  for (let i = 0; i < 600 && probe.state === 'rolling'; i++) {
    probe.step()
    if (probe.scratched) break
    if (!bank || distance(end, bank) < 300) end = Vector.clone(probe.table.cue.position)
    if (probe.cueContacts.length) {
      if (bank || probe.cueContacts[0] !== 'rail' || probe.cueContacts.length > 1) break
      bank = end
    }
    if (bank && distance(end, bank) >= 300 && !probe.table.barrels.length) break
  }
  return { bank, end, bursts: probe.cueContacts.includes('barrel') ? probe.bursts : [] }
}
