import { createTable, height, radius, topBank, width } from './game/table.ts'
import './style.css'

const canvas = document.createElement('canvas')
canvas.width = width
canvas.height = height
document.querySelector('#scene')!.append(canvas)
const ctx = canvas.getContext('2d')!
const { cue, target } = createTable()
const bank = topBank(cue.position, target.position)
ctx.fillStyle = '#6e4128'
ctx.fillRect(0, 0, width, height)
ctx.fillStyle = '#105c55'
ctx.fillRect(30, 30, width - 60, height - 60)
ctx.strokeStyle = '#f6d29c'
ctx.setLineDash([8, 7])
ctx.beginPath()
ctx.moveTo(cue.position.x, cue.position.y)
ctx.lineTo(bank.x, bank.y)
ctx.lineTo(target.position.x, target.position.y)
ctx.stroke()

function disk(x: number, y: number, r: number, color: string) {
  ctx.beginPath()
  ctx.arc(x, y, r, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()
}

for (const x of [30, width / 2, width - 30]) {
  for (const y of [30, height - 30]) disk(x, y, 19, '#11181a')
}
disk(cue.position.x, cue.position.y, radius, '#fff8dc')
disk(bank.x, bank.y, 5, '#ffdd82')
disk(target.position.x, target.position.y, radius, '#c94121')
disk(target.position.x, target.position.y, 7, '#ffe9ac')
