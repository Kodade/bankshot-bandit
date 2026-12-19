import { barrelRadius, reach, cushions, guide, pockets, obstacles, radius, type Game, type Point } from './game/table.ts'

export const view = { x: 40, y: 110, width: 1520, height: 828 }
type Paint = string | CanvasGradient

export function renderer(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  ctx.translate(-view.x, -view.y)

  function fill(color: Paint, edge?: string, thickness = 2) {
    ctx.fillStyle = color
    ctx.fill()
    if (edge) {
      ctx.strokeStyle = edge
      ctx.lineWidth = thickness
      ctx.stroke()
    }
  }
  function disk(x: number, y: number, r: number, color: Paint, edge?: string, thickness?: number) {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    fill(color, edge, thickness)
  }
  function polygon(points: Point[], color: Paint, edge?: string) {
    ctx.beginPath()
    for (const { x, y } of points) ctx.lineTo(x, y)
    ctx.closePath()
    fill(color, edge)
  }
  function shine(x: number, y: number, r: number, colors: string[]) {
    const gradient = ctx.createRadialGradient(x - r * .35, y - r * .45, 1, x, y, r)
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color))
    return gradient
  }
  function star(x: number, y: number, size: number, color: string) {
    polygon(Array.from({ length: 10 }, (_, i) => {
      const r = i % 2 ? size * .46 : size
      return { x: x + r * Math.sin(i * Math.PI / 5), y: y - r * Math.cos(i * Math.PI / 5) }
    }), color)
  }

  function bed() {
    const wood = ctx.createLinearGradient(0, 120, 0, 928)
    ;['#381909', '#9e5125', '#53210c', '#93461b', '#301104'].forEach((c, i) => wood.addColorStop(i / 4, c))
    for (const inset of [0, 9, 16]) {
      ctx.beginPath()
      ctx.roundRect(54 + inset, 118 + inset, 1492 - 2 * inset, 812 - 2 * inset, 76 - inset)
      fill(wood, inset ? '#d58a3b' : '#ffb84e', inset ? 2 : 4)
    }
    ctx.save()
    ctx.clip()
    for (let y = 138; y < 915; y += 4) {
      ctx.fillStyle = y % 3 ? '#2d0f0844' : '#ffb84e33'
      ctx.fillRect(0, y, 1600, 1.5)
    }
    ctx.restore()
    ctx.beginPath()
    ctx.roundRect(89, 152, 1422, 744, 45)
    fill(shine(800, 524, 858, ['#228c7d', '#117a70', '#074741']), '#311b0e', 8)
    ctx.fillStyle = '#ffebc244'
    ctx.fillRect(459, 184, 2, 680)
    for (const x of [460, 1140]) disk(x, 524, 4, '#ffebc299')
    for (const points of cushions) {
      ctx.shadowColor = '#001e18'
      ctx.shadowBlur = 12
      polygon(points, '#0b5346', '#062d27')
      ctx.shadowBlur = 0
      ctx.beginPath()
      ctx.moveTo(points[0].x, points[0].y)
      ctx.lineTo(points[1].x, points[1].y)
      ctx.strokeStyle = '#27917b'
      ctx.lineWidth = 3
      ctx.stroke()
    }
    for (const { x, y } of pockets) {
      disk(x, y, 47, '#341803', '#efaa50', 4)
      disk(x, y, 42, '#090e0d', '#986037', 2)
    }
    function diamond(x: number, y: number, w: number, h: number) {
      polygon([{ x: x - w, y }, { x, y: y - h }, { x: x + w, y }, { x, y: y + h }], '#ffebc2')
    }
    for (const x of [290, 460, 630, 970, 1140, 1310]) {
      for (const y of [138, 910]) diamond(x, y, 11, 5)
    }
    for (const y of [354, 524, 694]) {
      for (const x of [74, 1526]) diamond(x, y, 5, 11)
    }
  }

  function blockers(game: Game) {
    for (const block of obstacles[game.challenge]) {
      const { x, y } = block
      if ('width' in block) {
        const { width, height } = block
        ctx.beginPath()
        ctx.rect(x - width / 2, y - height / 2, width, height)
        fill('#51200e', '#d58a3b', 4)
        ctx.fillStyle = '#874110'
        ctx.fillRect(x - 15, y - height / 2, 6, height)
        for (const dy of [-110, 110]) {
          ctx.fillStyle = '#17181a'
          ctx.fillRect(x - width / 2, y + dy - 16, width, 32)
          disk(x, y + dy, 9, '#bab7aa', '#49433d')
        }
        continue
      }
      const r = block.radius
      if (game.challenge === 'Silver Bell') {
        disk(x, y, r, shine(x, y, r, ['#fff', '#a4c5d3', '#374357']), '#dae8ef', 4)
        disk(x, y, r - 10, 'transparent', '#374357', 4)
        disk(x, y, 17, '#374357', '#fff', 3)
        continue
      }
      disk(x + 3, y + 9, r + 3, '#042822aa')
      disk(x, y + 5, r, '#612e11', '#341809', 4)
      disk(x, y, r, shine(x, y, r, ['#fff3b0', '#ffb84e', '#874110']), '#ffd37a', 3)
      disk(x, y, r - 7, 'transparent', '#873f15', 3)
      star(x, y, 23, '#a95919')
    }
  }
  bed()
  const background = document.createElement('canvas')
  background.width = canvas.width
  background.height = canvas.height
  background.getContext('2d')!.drawImage(canvas, 0, 0)

  function barrel({ x, y }: Point) {
    disk(x + 4, y + 7, barrelRadius, '#00131088')
    disk(x, y, barrelRadius, shine(x, y, barrelRadius, ['#efae60', '#ad5522', '#642708']), '#381909', 4)
    ctx.save()
    ctx.clip()
    ctx.fillStyle = '#572609'
    for (const dx of [-20, -6, 6, 20]) ctx.fillRect(x + dx, y - 38, 3, 76)
    for (const dy of [-24, 24]) {
      ctx.fillStyle = '#17181a'
      ctx.fillRect(x - 38, y + dy - 6, 76, 12)
      ctx.fillStyle = '#bab7aa'
      ctx.fillRect(x - 38, y + dy - 5, 76, 3)
    }
    ctx.restore()
    disk(x, y, 16, '#b42d17', '#ffebc2', 2)
    ctx.fillStyle = '#ffebc2'
    ctx.fillRect(x - 3, y - 11, 6, 13)
    disk(x, y + 8, 3, '#ffebc2')
  }

  function blast(zones: Point[], live: boolean) {
    ctx.save()
    ctx.beginPath()
    ctx.rect(120, 184, 1360, 680)
    ctx.clip()
    for (const { x, y } of zones) {
      ctx.setLineDash(live ? [] : [18, 12])
      disk(x, y, reach, live ? '#ffb84e55' : '#ffb84e20', '#ffce71', 5)
      ctx.setLineDash([])
      if (live) star(x, y, 52, '#ffebc2')
      else disk(x, y, barrelRadius + 9, 'transparent', '#ffebc2', 5)
    }
    ctx.restore()
  }

  function aim(game: Game, angle: number, power: number) {
    const { bank, end, bursts } = guide(game, angle, power || 1)
    blast(bursts, false)
    const { x, y } = game.table.cue.position
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(x, y)
    if (bank) ctx.lineTo(bank.x, bank.y)
    ctx.lineTo(end.x, end.y)
    ctx.setLineDash([11, 10])
    ctx.strokeStyle = '#fffae6'
    ctx.lineWidth = 3.5
    ctx.stroke()
    if (bank) {
      ctx.setLineDash([6, 5])
      disk(bank.x, bank.y, radius, '#ffebc214', '#ffebc2', 3)
      disk(bank.x, bank.y, 6, '#ffebc2')
    }
    ctx.restore()
    stick(x, y, angle, 42 + power * 90)
  }
  function stick(x: number, y: number, angle: number, gap: number) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(-angle * Math.PI / 180)
    ctx.translate(-gap, 0)
    polygon([{ x: 0, y: -4 }, { x: -308, y: -11 }, { x: -308, y: 11 }, { x: 0, y: 4 }], '#f8c786', '#51200e')
    ctx.fillStyle = '#35180d'
    ctx.fillRect(-308, -10, 159, 20)
    ctx.fillStyle = '#ffb84e'
    for (const pos of [-196, -182]) ctx.fillRect(pos, -10, 6, 20)
    ctx.fillStyle = '#fff8db'
    ctx.fillRect(-13, -5, 12, 10)
    ctx.restore()
  }

  return (game: Game, angle: number, power: number, stroke: number, reducedMotion: boolean) => {
    ctx.clearRect(view.x, view.y, view.width, view.height)
    ctx.drawImage(background, view.x, view.y)
    blockers(game)
    const { cue, targets, barrels } = game.table
    if (game.state === 'ready') aim(game, angle, power)
    const { x, y } = cue.position
    if (!reducedMotion && stroke) stick(x, y, angle, radius + stroke * 90)
    if (!reducedMotion && game.state === 'rolling' && game.flashTicks) blast(game.bursts, true)
    for (const keg of barrels) barrel(keg.position)
    for (const target of targets) {
      const { x, y } = target.position
      disk(x + 3, y + 6, radius, '#00131088')
      disk(x, y, radius, shine(x, y, radius, ['#49433d', '#17181a', '#040507']))
      if (game.challenge === 'Silver Bell') disk(x, y, 24, '#a4c5d3', '#fff', 4)
      if (game.challenge === 'Iron Horse') {
        ctx.fillStyle = '#db452a'
        ctx.fillRect(x - 25, y - 10, 50, 20)
      }
      disk(x, y, 17, '#ffebc2')
      ctx.fillStyle = '#17181a'
      ctx.textAlign = 'center'
      ctx.font = '900 32px Georgia, serif'
      ctx.fillText('8', x, y + 11)
      ctx.setLineDash([13, 8])
      disk(x, y, 39, 'transparent', '#ffb84e', 4)
      ctx.setLineDash([])
      star(x, y - 57, 14, '#ffb84e')
    }
    if (!game.scratched || game.state !== 'rolling') {
      disk(x + 3, y + 7, radius, '#04272188')
      disk(x, y, radius, shine(x, y, radius, ['#fff', '#ffebc2', '#d27835']))
      disk(x - 10, y - 12, 6, 'white')
    }
  }
}
