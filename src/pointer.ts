type Drag = { x: number, y: number, scaleX: number, scaleY: number }

// The last reachable pixel is inside the viewport. Ignore stationary axes.
function edgeFraction(start: number, delta: number, size: number) {
  const room = delta < 0 ? start - 1 : size - 1 - start
  return Math.abs(delta) / Math.max(1, room)
}

export function pointerAim(drag: Drag, x: number, y: number, width: number, height: number) {
  const dx = (drag.x - x) * drag.scaleX
  const dy = (y - drag.y) * drag.scaleY
  const distance = Math.hypot(dx, dy)
  // Whichever comes first along this drag direction, 300 units or a viewport edge.
  const power = distance < 16 ? 0 : Math.min(1, Math.max(
    distance / 300,
    edgeFraction(drag.x, x - drag.x, width),
    edgeFraction(drag.y, y - drag.y, height),
  ))
  return { power, angle: Math.atan2(dy, dx) * 180 / Math.PI }
}
