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
export type Contact = 'rail' | 'jaw' | 'post' | 'eight' | 'scratch' | 'bounty'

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

export function createTable(origin = start, mark = { x: 1210, y: 632.3 }) {
  const engine = Engine.create()
  engine.gravity.scale = 0
  const cue = ball('cue', origin)
  const target = ball('eight', mark)
  const rails = cushions.map(vertices => {
    const { x, y } = Matter.Vertices.centre(vertices)
    return Bodies.fromVertices(x, y, [vertices.slice()], { isStatic: true, label: 'rail' })
  })
  const sensors = pockets.map(({ x, y }) =>
    Bodies.circle(x, y, 15, { isStatic: true, isSensor: true, label: 'pocket' }))
  Composite.add(engine.world, [
    ...rails, ...sensors, Bodies.circle(post.x, post.y, post.radius, { isStatic: true, label: 'post' }, 64),
    cue, target,
  ])
  return { engine, cue, target }
}

export function impulse(angle: number, power: number) {
  const radians = angle * Math.PI / 180
  return { x: Math.cos(radians) * maxSpeed * power, y: -Math.sin(radians) * maxSpeed * power }
}

function scratchReturn(target: Point) {
  const clear = (spot: Point) => Vector.magnitude(Vector.sub(target, spot)) >= radius * 2 + 1
  if (clear(start)) return start
  const above = { x: start.x, y: start.y - 64 }
  // The two alternates are 128 apart, so the eight cannot block both.
  return clear(above) ? above : { x: start.x, y: start.y + 64 }
}

export class Game {
  table: ReturnType<typeof createTable>
  remaining = shots
  state: 'ready' | 'rolling' | 'won' | 'lost' = 'ready'
  paused = false
  scratched = false
  pocketed = false
  contacts: Contact[] = []

  constructor(origin = start, mark?: Point) {
    this.table = this.layout(origin, mark)
  }

  private layout(origin: Point, mark?: Point) {
    const table = createTable(origin, mark)
    const { engine, cue, target } = table
    Events.on(engine, 'collisionStart', ({ pairs }) => {
      for (const { bodyA, bodyB, collision } of pairs) {
        const [moving, other] = bodyA.isStatic ? [bodyB, bodyA] : [bodyA, bodyB]
        if (other.label === 'pocket') {
          if (moving === cue && !this.scratched) {
            this.scratched = true
            this.contacts.push('scratch')
          } else if (moving === target && !this.pocketed) {
            this.pocketed = true
            this.contacts.push('bounty')
          }
        } else if (other.label === 'rail') {
          const { x, y } = collision.normal
          this.contacts.push(Math.abs(x * y) > .001 ? 'jaw' : 'rail')
        } else {
          this.contacts.push(other.isStatic ? 'post' : 'eight')
        }
      }
    })
    return table
  }

  retry() {
    this.table = this.layout(start)
    this.remaining = shots
    this.state = 'ready'
    this.paused = this.scratched = this.pocketed = false
    this.contacts.length = 0
  }

  shoot(angle: number, power: number) {
    if (this.paused || this.state !== 'ready' || !(power > 0 && power <= 1) || !Number.isFinite(angle)) return false
    this.remaining--
    this.state = 'rolling'
    this.scratched = false
    Body.setVelocity(this.table.cue, impulse(angle, power))
    return true
  }

  step() {
    this.contacts.length = 0
    if (this.state !== 'rolling' || this.paused) return
    const { engine, cue, target } = this.table
    Engine.update(engine, tick)
    if (this.contacts.includes('scratch')) Composite.remove(engine.world, cue)
    if (this.contacts.includes('bounty')) Composite.remove(engine.world, target)
    let rolling = false
    for (const body of [cue, target]) {
      if (body === cue ? this.scratched : this.pocketed) continue
      // Rolling resistance shortens the low-speed tail without changing the opening bank.
      if (body.speed < 10) {
        Body.setSpeed(body, Math.max(0, body.speed - .036))
      }
      if (body.speed > 0.01) rolling = true
      else Body.setVelocity(body, { x: 0, y: 0 })
    }
    if (rolling) return
    const origin = this.scratched ? scratchReturn(target.position) : cue.position
    // Clear residual spin and cached contact impulses between strokes. The guide
    // and the next live shot both start from these exact resting centers.
    if (!this.pocketed) this.table = this.layout(origin, target.position)
    else if (this.scratched) Body.setPosition(cue, origin)
    this.state = this.pocketed ? 'won' : this.remaining ? 'ready' : 'lost'
  }
}

// Probe a fresh world so planning never spends a shot or moves the live balls.
export function guide(game: Game, angle: number, power: number) {
  const { cue, target } = game.table
  const probe = new Game(cue.position, target.position)
  probe.shoot(angle, power)
  let bank: Point | undefined
  let end = Vector.clone(cue.position)
  for (let i = 0; i < 600 && probe.state === 'rolling'; i++) {
    probe.step()
    if (probe.scratched) break
    end = Vector.clone(probe.table.cue.position)
    if (probe.contacts.length) {
      if (bank || probe.contacts[0] !== 'rail' || probe.contacts.length > 1) break
      bank = end
    }
    if (bank && Vector.magnitude(Vector.sub(end, bank)) >= 300) break
  }
  return { bank, end }
}
