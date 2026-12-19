import { Circuit } from './game/circuit.ts'
import { challenges, Game, shots, tick, type Challenge } from './game/table.ts'
import { renderer, view } from './render.ts'
import { pointerAim } from './pointer.ts'
import './style.css'

const byId = (id: string) => document.getElementById(id)!
const canvas = document.querySelector('canvas')!
const draw = renderer(canvas)
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
const modal = document.querySelector('dialog')!
const powerMeter = document.querySelector('meter')!
const circuit = new Circuit(() => window.localStorage)
const buttons: Record<Challenge, string> = {
  'First bank': 'play', 'Trick shots': 'trick', 'Silver Bell': 'silver', 'Iron Horse': 'iron',
}
const trickRules = byId('rules').textContent
const rules: Record<Challenge, string> = {
  'First bank': '',
  'Trick shots': trickRules,
  'Silver Bell': 'The silver eight weighs half as much as the cue and runs farther. Bank off the bottom rail left of center to slip past the twin bumpers.',
  'Iron Horse': 'The red-striped eight weighs twice as much as the cue. Bank above the timber at full power to drive it into the lower right.',
}
function bestLabel(name: Challenge) {
  const best = circuit.best(name)
  return best ? `Best ${best.score} · ${best.used} shot${best.used === 1 ? '' : 's'}` : 'No clear yet'
}
function standings() {
  for (const name of challenges) {
    const id = buttons[name]
    const open = circuit.open(name)
    byId(id).toggleAttribute('disabled', !open)
    byId(id + '-best').textContent = open ? bestLabel(name)
      : name === 'Silver Bell' ? 'Locked · Win either Copper Spur table' : 'Locked · Win Silver Bell'
  }
  if (modal.open && game.state === 'won') receipt()
  byId('storage').textContent = circuit.unsaved.size
    ? 'Session only for ' + [...circuit.unsaved].join(', ') + '. Existing saves left untouched.' : ''
}
window.addEventListener('storage', event => {
  if (event.key?.startsWith('bankshot-bandit:')) {
    circuit.refresh()
    standings()
  }
})
standings()
const initialAngle = (name: Challenge) => name === 'Silver Bell' ? 318.086 : 40.086
const game = new Game()
let angle = initialAngle(game.challenge)
let power = 0
let drag: { id: number, x: number, y: number, scaleX: number, scaleY: number } | undefined
let charge: number | undefined
let stroke = 0
let elapsed = 0
let previous = 0
let dirty = true
let muted = false
let audio: AudioContext | undefined
let output: GainNode | undefined
reducedMotion.addEventListener('change', () => { dirty = true })

function enableAudio() {
  if (muted || !window.AudioContext) return
  try {
    audio ??= new AudioContext()
    if (!output) {
      output = audio.createGain()
      output.connect(audio.destination)
    }
    if (audio.state === 'suspended') void audio.resume().catch(() => {})
  } catch { /* Audio may be unavailable in an embedded browser. */ }
}

function sound(frequency: number, duration = .06) {
  if (!audio || !output || muted || audio.state !== 'running') return
  const tone = audio.createOscillator()
  const volume = audio.createGain()
  const now = audio.currentTime
  tone.type = 'triangle'
  tone.frequency.setValueAtTime(frequency, now)
  tone.frequency.exponentialRampToValueAtTime(frequency / 3, now + duration)
  volume.gain.setValueAtTime(.16, now)
  volume.gain.exponentialRampToValueAtTime(.0001, now + duration)
  tone.connect(volume).connect(output)
  tone.start()
  tone.stop(now + duration)
}

function status(message: string) {
  byId('status').textContent = message
  byId('status').classList.toggle('scratch', message.includes('Scratch'))
}

function hud() {
  byId('left').textContent = String(game.remaining).padStart(2, '0')
  byId('pips').innerHTML = '<i></i>'.repeat(game.remaining)
  byId('count').textContent = game.claimed + ' / ' + game.goal
  byId('score').textContent = String(game.score)
  const silver = game.challenge === 'Silver Bell'
  const iron = game.challenge === 'Iron Horse'
  const saloon = silver || iron ? game.challenge : 'Copper Spur'
  byId('saloon').textContent = saloon
  canvas.setAttribute('aria-label', 'Aim on the ' + saloon)
  byId('challenge').textContent = silver ? 'Light eight' : iron ? 'Heavy eight' : game.challenge
  byId('rules').textContent = rules[game.challenge]
  byId('rules').hidden = game.challenge === 'First bank'
}

function cancel() {
  const id = drag?.id
  drag = undefined
  if (id !== undefined && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id)
  charge = undefined
  power = 0
  dirty = true
  if (game.state === 'ready') status('Drag back from the cue ball or hold Space')
}

function restart(challenge = game.challenge) {
  if (!circuit.open(challenge)) return
  cancel()
  game.retry(challenge)
  angle = initialAngle(challenge)
  elapsed = stroke = 0
  byId('intro').hidden = true
  byId('game').hidden = false
  modal.close()
  hud()
  status({
    'First bank': 'Bank around the post. Pocket the eight.',
    'Trick shots': 'Bank into a barrel. Clear both eights.',
    'Silver Bell': 'Bank low. The silver eight runs far.',
    'Iron Horse': 'Bank high. Hit the heavy eight hard.',
  }[challenge])
  canvas.focus({ preventScroll: true })
  window.scrollTo(0, 0)
}

function receipt() {
  const won = game.state === 'won'
  const { bounty, bank, chain, barrel } = game.last
  const bonuses = [bounty && `Bounty +${bounty}`, bank && `Bank +${bank}`,
    barrel && `Barrels +${barrel}`, chain && `Chain +${chain}`].filter(Boolean)
  const detail = bonuses.length ? 'Last shot · ' + bonuses.join(' · ') : ''
  const record = won ? bestLabel(game.challenge) + (circuit.unsaved.has(game.challenge) ? ' (session only)' : '') : ''
  const complete = won && game.challenge === 'Iron Horse' ? 'Circuit complete!' : ''
  byId('receipt').textContent = game.paused ? '' : [`Score ${game.score}`, detail, record, complete].filter(Boolean).join('\n')
}

function showMenu() {
  const won = game.state === 'won'
  modal.classList.toggle('claimed', won)
  byId('title').textContent = game.paused ? 'Paused' : won ? '★ Claimed ★' : 'Out of shots'
  const used = shots - game.remaining
  byId('summary').textContent = game.paused ? 'Your table is waiting.'
    : (game.scratched ? 'Scratch. ' : '') + used + (used === 1 ? ' shot used' : ' shots used')
  const next = game.challenge === 'Silver Bell' ? 'Iron Horse' : 'Silver Bell'
  byId('next').hidden = !won || game.challenge === 'Iron Horse'
  byId('next').textContent = 'Next · ' + next
  byId('next').onclick = () => restart(next)
  receipt()
  byId('action').textContent = game.paused ? 'Resume' : 'Play again'
  modal.showModal()
}

function pause() {
  if (byId('game').hidden || modal.open) return
  cancel()
  game.paused = true
  showMenu()
}

for (const name of challenges) byId(buttons[name]).onclick = () => restart(name)
byId('retry').onclick = () => restart()
byId('pause').onclick = pause
byId('mute').onclick = () => {
  muted = !muted
  if (output) output.gain.value = muted ? 0 : 1
  const button = byId('mute')
  button.title = muted ? 'Unmute sound' : 'Mute sound'
  button.setAttribute('aria-label', button.title)
  button.querySelector('use')!.setAttribute('href', '/icons/controls.svg#' + (muted ? 'muted' : 'sound'))
  canvas.focus({ preventScroll: true })
}
byId('home').onclick = () => {
  modal.close()
  byId('game').hidden = true
  byId('intro').hidden = false
  byId(buttons[game.challenge]).focus()
}
byId('action').onclick = () => {
  if (!game.paused) return restart()
  game.paused = false
  previous = performance.now()
  modal.close()
  canvas.focus({ preventScroll: true })
}
modal.oncancel = event => {
  event.preventDefault()
  if (game.paused) byId('action').click()
}
window.addEventListener('blur', pause)
document.addEventListener('visibilitychange', () => { if (document.hidden) pause() })

function shoot() {
  if (game.shoot(angle, power)) {
    stroke = 80
    elapsed = 0
    previous = performance.now()
    hud()
    status('Cue struck')
    sound(950)
  }
  cancel()
}

canvas.onpointerdown = event => {
  if (event.button !== 0 || drag || charge !== undefined || game.state !== 'ready' || game.paused) return
  const rect = canvas.getBoundingClientRect()
  const scaleX = view.width / rect.width
  const scaleY = view.height / rect.height
  const x = view.x + (event.clientX - rect.left) * scaleX
  const y = view.y + (event.clientY - rect.top) * scaleY
  const cue = game.table.cue.position
  const tolerance = Math.max(46, 28 * scaleX)
  if (Math.hypot(x - cue.x, y - cue.y) > tolerance) {
    status('Start on the ivory cue ball')
    return
  }
  enableAudio()
  canvas.focus({ preventScroll: true })
  canvas.setPointerCapture(event.pointerId)
  // Measure pointer travel in the viewport so scrolling the table adds no power.
  drag = { id: event.pointerId, x: event.clientX, y: event.clientY, scaleX, scaleY }
  status('Pull back to aim')
}
function pull(event: PointerEvent) {
  if (!drag || event.pointerId !== drag.id) return
  const { clientWidth, clientHeight } = document.documentElement
  const aim = pointerAim(drag, event.clientX, event.clientY, clientWidth, clientHeight)
  power = aim.power
  if (power) angle = aim.angle
  status(power ? 'Release to shoot · Esc cancels' : 'Pull back to aim')
  dirty = true
}
canvas.onpointermove = pull
canvas.onpointerup = event => {
  if (event.pointerId !== drag?.id) return
  pull(event)
  shoot()
}
canvas.onpointercancel = canvas.onlostpointercapture = event => {
  if (event.pointerId === drag?.id) cancel()
}

function buildPower() {
  if (charge === undefined) return
  power = Math.min(1, .12 + (performance.now() - charge) / 1100)
  dirty = true
}
canvas.onkeydown = event => {
  const arrow = event.key.startsWith('Arrow')
  if (event.code === 'Space' || arrow) event.preventDefault()
  if (game.paused || game.state !== 'ready') return
  if (event.key === 'Escape') return cancel()
  if (drag) return
  if (event.code === 'Space') {
    if (event.repeat || charge !== undefined) return
    enableAudio()
    charge = performance.now()
    status('Release to shoot · Esc cancels')
  } else if (arrow) {
    const direction = ['ArrowLeft', 'ArrowUp'].includes(event.key) ? 1 : -1
    angle += direction * (event.shiftKey ? .1 : 1)
    if (charge === undefined) status('Aim ' + angleLabel() + ' · Hold Space for power')
    dirty = true
  }
}
canvas.onkeyup = event => {
  if (event.code === 'Space' && charge !== undefined) {
    buildPower()
    shoot()
  }
}
canvas.onblur = () => { if (charge !== undefined || drag) cancel() }

function simulate() {
  game.step()
  for (const contact of game.contacts) {
    const pocket = contact === 'scratch' || contact === 'bounty'
    sound(contact === 'barrel' ? 100 : pocket ? 150 : contact === 'eight' ? 760 : 350, pocket ? .18 : .07)
    status({
      barrel: 'Barrel blast!', rail: 'Cushion!', jaw: 'Pocket jaw',
      post: game.challenge === 'Silver Bell' ? 'Silver bumper' : game.challenge === 'Iron Horse' ? 'Timber' : 'Brass post',
      eight: 'Eight struck', scratch: 'Scratch!', bounty: 'Eight pocketed!',
    }[contact])
  }
  if (game.state === 'rolling') return
  hud()
  if (game.state === 'ready') {
    const earned = game.last.total ? `+${game.last.total} points` : ''
    status([game.scratched && 'Scratch! Cue returned.', earned].filter(Boolean).join(' ') || 'Miss. Line up another shot.')
  } else {
    if (game.state === 'won') {
      circuit.finish(game)
      standings()
    }
    showMenu()
  }
}

function angleLabel() {
  return ((angle % 360 + 360) % 360).toFixed(3) + '°'
}

function frame(now: number) {
  requestAnimationFrame(frame)
  if (byId('game').hidden || game.paused) return
  const delta = Math.max(0, Math.min(now - previous, 100))
  previous = now
  if (charge !== undefined && power < 1) buildPower()
  if (game.state === 'rolling') {
    elapsed += delta
    if (stroke) {
      const advance = Math.min(stroke, elapsed)
      stroke -= advance
      elapsed -= advance
    }
    while (elapsed >= tick && game.state === 'rolling') {
      simulate()
      elapsed -= tick
    }
    dirty = true
  }
  if (!dirty) return
  dirty = false
  powerMeter.value = power
  byId('percent').textContent = Math.floor(power * 100) + '%'
  byId('angle').textContent = angleLabel()
  draw(game, angle, power, stroke / 80, reducedMotion.matches)
}
requestAnimationFrame(frame)

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('/sw.js').catch(() => {
    // Private browsing or an incomplete update must not block online play.
  })
}
