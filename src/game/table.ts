import Matter from 'matter-js'

export const width = 800
export const height = 400
export const radius = 15

// Mirror the target across the cue ball's center line at top-rail contact.
export function topBank(cue: Matter.Vector, target: Matter.Vector) {
  const y = 30 + radius
  if (cue.y <= y || target.y <= y) throw new RangeError('Both centers must be below the rail')
  const t = (cue.y - y) / (cue.y + target.y - 2 * y)
  return { x: cue.x + (target.x - cue.x) * t, y }
}

export function createTable() {
  const engine = Matter.Engine.create()
  engine.gravity.scale = 0
  const cue = Matter.Bodies.circle(155, 182, radius, { restitution: 0.95 })
  const target = Matter.Bodies.circle(590, 256, radius, { restitution: 0.95 })
  const rail = Matter.Bodies.rectangle(width / 2, 15, width, 30, {
    isStatic: true,
  })
  Matter.Composite.add(engine.world, [rail, cue, target])
  return { engine, cue, target }
}
