import { maps, TONES } from './network.mjs'
import { Dispatch } from './dispatch.mjs'
import { Scenery, loadImage } from './scenery.mjs'
import { Effects } from './sound.mjs'
import { icon, fillIcons, ticket } from './icons.mjs'

const $ = (id) => document.getElementById(id)
const store = {
  read(key, fallback) {
    try {
      return JSON.parse(localStorage.getItem('switchyard.v1.' + key)) ?? fallback
    } catch {
      return fallback
    }
  },
  write(key, value) {
    try {
      localStorage.setItem('switchyard.v1.' + key, JSON.stringify(value))
    } catch {}
  },
}
const sound = new Effects(store.read('audio', true) === true)
const modal = $('modal'),
  content = $('dialogContent')
let scene,
  run,
  index = 0,
  speed = 1,
  gateButtons = [],
  resumeAfter = false,
  touched = false
let finishAt = 0,
  feedbackUntil = 0,
  feedback = ''
const rates = [0.5, 1, 2]
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const mobile = matchMedia('(pointer:coarse)')
function number(i) {
  return String(i + 1).padStart(2, '0')
}
function speak(text) {
  $('news').textContent = text
}
function announceTrain(train) {
  speak('Train ' + train.id + '. ' + TONES[train.goal].name + '.')
}
function score() {
  $('delivered').textContent = run.good
  $('target').textContent = run.endless ? '/ ∞' : '/ ' + run.total
  $('hearts').innerHTML = icon('heart').repeat(3 - run.errors) + icon('empty').repeat(run.errors)
  $('score').setAttribute(
    'aria-label',
    run.good + ' delivered, ' + (3 - run.errors) + ' lives left',
  )
  $('hearts').title = 3 - run.errors + ' lives left'
}
function queue() {
  $('tickets').innerHTML = [0, 1, 2]
    .map((i) => ticket(i < run.remaining ? run.queue[i] : null))
    .join('')
}
function hint() {
  const ready = run.phase === 'ready'
  let text = ''
  if (run.phase === 'paused') text = 'Paused · You can still flip switches.'
  else if (run.done) text = run.phase === 'won' ? 'Shift complete!' : 'End of shift'
  else if (feedback && run.time < feedbackUntil) text = feedback
  else if (ready || (!touched && run.good === 0))
    text =
      '<span data-icon="pointer">' +
      icon('pointer') +
      '</span>Tap the yellow switches to match trains to stations.'
  else if (run.streak >= 3) text = run.streak + ' in a row!'
  else if (run.remaining === 0) text = 'Last trains on the line'
  else
    text = run.endless
      ? 'Endless · ' + run.sent + ' dispatched'
      : 'Train ' + run.sent + ' of ' + run.total
  $('tip').innerHTML = text
}
function controls() {
  const playing = run.phase === 'running',
    ready = run.phase === 'ready'
  $('play').innerHTML =
    icon(playing ? 'pause' : 'play') +
    (playing ? 'Pause' : ready ? 'Start shift' : run.done ? 'Results' : 'Resume')
  $('play').classList.toggle('live', !ready)
  $('play').title = playing ? 'Pause (Space)' : ready ? 'Start shift (Space)' : 'Resume (Space)'
  $('restart').hidden = ready || run.done
  $('speed').textContent = rates[speed] + '×'
  $('speed').setAttribute('aria-label', 'Speed ' + rates[speed] + ' times. Change speed')
  hint()
}
function place() {
  const s = scene.scale
  const diameter = Math.min(
    innerHeight <= 460 ? 36 : innerWidth <= 650 ? 42 : 65,
    Math.max(mobile.matches ? 40 : 34, s * 1.27),
  )
  run.map.keys.forEach((key, i) => {
    const [x, y] = scene.screen(...key.end, 0.284)
    const b = gateButtons[i]
    b.style.left = x + 'px'
    b.style.top = y + 'px'
    b.style.setProperty('--size', diameter + 'px')
    showGate(i)
  })
  $('fit').hidden = scene.zoom === 1
  $('zoom').hidden = scene.zoom >= 3
}
function showGate(i) {
  const key = run.map.keys[i],
    b = gateButtons[i],
    option = run.gates[i]
  const e = key.out[option]
  const p = e.at(2.6)
  let a = (scene.bearing(Math.atan2(p.z - key.end[1], p.x - key.end[0])) * 180) / Math.PI
  if (scene.vertical && Math.abs(a - 90) < 8) a = 90
  if (!scene.vertical && Math.abs(a) < 8) a = 0
  b.style.setProperty('--angle', a + 'deg')
  b.classList.toggle('pulse', i === 0 && !touched && run.phase === 'ready')
  const labels = (edge) => edge.targets.map((t) => TONES[t].name.toLowerCase()).join(', ')
  const info =
    'Switch ' + (i + 1) + ' · ' + labels(e) + '. Flip for ' + labels(key.out[1 - option]) + '.'
  b.setAttribute('aria-label', info)
  b.setAttribute('title', info)
}
function change(i) {
  if (!run.switch(i)) return
  sound.click()
  touched = true
  gateButtons[0].classList.remove('pulse')
  showGate(i)
  speak(gateButtons[i].getAttribute('aria-label'))
  hint()
}
function newShift(next = index, endless = run?.endless ?? false) {
  dismiss(false)
  index = next
  run = new Dispatch(maps[index], endless)
  feedback = ''
  feedbackUntil = 0
  finishAt = 0
  touched = false
  $('place').textContent = run.map.name
  $('maps').title = 'Choose an island or play endless'
  $('maps').setAttribute('aria-label', run.map.name + '. Choose an island or play endless')
  $('signals').replaceChildren()
  gateButtons = run.map.keys.map((_, i) => {
    const b = document.createElement('button')
    b.className = 'switch'
    b.innerHTML =
      '<span class="arrow">' + icon('arrow') + '</span><span class="key">' + (i + 1) + '</span>'
    b.setAttribute('aria-keyshortcuts', String(i + 1))
    b.onclick = () => change(i)
    $('signals').appendChild(b)
    return b
  })
  score()
  queue()
  controls()
  if (endless) $('tip').innerHTML = 'Endless · Match as many trains as you can.'
  scene.load(index, run)
  scene.frame(0)
  announceTrain(run.trains[0])
}
function toggle() {
  if (run.done) return result()
  if (run.phase === 'ready') sound.whistle()
  else sound.click()
  run.toggle()
  controls()
  gateButtons.forEach((_, i) => showGate(i))
}
function changeRate() {
  sound.click()
  speed = (speed + 1) % rates.length
  $('speed').textContent = rates[speed] + '×'
  $('speed').setAttribute('aria-label', 'Speed ' + rates[speed] + ' times. Change speed')
  speak('Speed ' + rates[speed] + ' times')
}
function audioButton() {
  $('audio').innerHTML = icon(sound.enabled ? 'sound' : 'mute')
  $('audio').setAttribute('aria-label', sound.enabled ? 'Mute sounds' : 'Turn sounds on')
}
function mute() {
  sound.enabled = !sound.enabled
  store.write('audio', sound.enabled)
  if (sound.enabled) {
    sound.unlock()
    sound.click()
  }
  audioButton()
}
function personal(id, kind) {
  const v = store.read(kind + id, 0)
  return Number.isSafeInteger(v) && v > 0 ? v : 0
}
function remember() {
  const key = run.endless ? 'best' : 'medal'
  const value = run.endless ? run.good : run.phase === 'won' ? 3 - run.errors : 0
  store.write(key + index, Math.max(personal(index, key), value))
}
function onEvent(action, train, edge) {
  if (action === 'launch') {
    queue()
    announceTrain(train)
    hint()
  }
  if (action === 'pass') {
    const b = gateButtons[run.map.keys.indexOf(edge)]
    if (!reduced.matches)
      b.animate([{ filter: 'brightness(1.7)' }, { filter: 'brightness(1)' }], { duration: 288 })
  }
  if (action === 'correct' || action === 'error') {
    sound.arrive(train.success)
    score()
    scene.burst(edge, train.success)
    feedback = train.success
      ? run.streak >= 3
        ? run.streak + ' in a row!'
        : 'Delivered to ' + TONES[edge.key].name.toLowerCase() + '!'
      : 'Wrong station · One heart lost'
    feedbackUntil = run.time + 1.63
    speak(feedback)
    hint()
  }
  if (action === 'finish') {
    remember()
    controls()
    finishAt = performance.now() + 1010
    gateButtons.forEach((b) => (b.disabled = true))
  }
}

function open(view, html, wide = false) {
  if (!modal.open) {
    resumeAfter = run.phase === 'running'
    if (resumeAfter) {
      run.toggle()
      controls()
    }
  }
  modal.dataset.view = view
  modal.classList.toggle('wide', wide)
  content.innerHTML = html
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  const close = $('close')
  if (close) close.onclick = () => dismiss()
  content.querySelector('[autofocus],button')?.focus({ preventScroll: true })
}
function dismiss(resume = true) {
  if (!modal.open) return
  modal.close()
  if (resume && resumeAfter && run.phase === 'paused') {
    run.toggle()
    controls()
  }
  resumeAfter = false
  content.replaceChildren()
}
const closeButton =
  '<button id="close" class="close" aria-label="Close">' + icon('close') + '</button>'
function help() {
  open(
    'help',
    closeButton +
      '<h2 id="modalHeading">How to play</h2>' +
      '<div class="instructions">' +
      '<span>' +
      ticket(0) +
      '</span><p><b>Match the train to its station.</b> Look for the same color and symbol above both.</p>' +
      '<span>' +
      icon('arrow') +
      '</span><p><b>Tap a yellow arrow</b> to change the track. The engine takes the highlighted path when it reaches the switch.</p>' +
      '<span>' +
      icon('heart') +
      '</span><p><b>Keep at least one heart.</b> A wrong station costs one. You can pause to plan or slow the trains to 0.5×.</p></div>' +
      '<div class="shortcuts"><span><kbd>1–4</kbd> Switch</span><span><kbd>P</kbd> Play / pause</span><span><kbd>S</kbd> Speed</span><span><kbd>M</kbd> Sound</span><span><kbd>+</kbd> Zoom, then drag</span></div>' +
      '<div class="actions"><button id="ok" class="primary">Got it</button></div>',
  )
  $('ok').onclick = () => dismiss()
}
function islands(endless = run.endless) {
  open(
    'islands',
    closeButton +
      '<h2 id="modalHeading">Choose an island</h2>' +
      '<div class="modes"><button aria-pressed="' +
      !endless +
      '" id="shiftMode">Shifts</button><button aria-pressed="' +
      endless +
      '" id="endlessMode">Endless</button></div>' +
      '<div class="islands"></div><p class="sub">' +
      (endless
        ? 'Keep going until you lose three hearts. Trains pick up speed over time.'
        : 'Finish a shift with all three hearts to earn three stars.') +
      '</p>',
    true,
  )
  $('shiftMode').onclick = () => islands(false)
  $('endlessMode').onclick = () => islands(true)
  maps.forEach((map, i) => {
    const item = document.createElement('button')
    const record = personal(i, endless ? 'best' : 'medal')
    const current = i === index && endless === run.endless
    if (current) item.className = 'selected'
    item.innerHTML =
      '<span class="info"><b>' +
      number(i) +
      ' · ' +
      map.name +
      '</b><small>' +
      map.ends.length +
      ' stations · ' +
      (endless ? 'Endless' : map.total + ' trains') +
      '</small></span>' +
      (record
        ? '<span class="medal">' +
          (endless ? 'Best ' + record : icon('star').repeat(Math.min(record, 3))) +
          '</span>'
        : '')
    const image = loadImage('island' + i)
    image.alt = ''
    image.style.background = ['#8fe0dc', '#9bdfd9', '#a3daed', '#f9b9a2'][i]
    item.prepend(image)
    item.onclick = () => {
      if (current && !run.done) return dismiss()
      if (run.phase === 'paused') confirmRestart(i, endless)
      else newShift(i, endless)
    }
    content.querySelector('.islands').appendChild(item)
  })
}
function confirmRestart(i = index, endless = run.endless) {
  const fresh = i === index && endless === run.endless
  open(
    'confirm',
    closeButton +
      '<h2 id="modalHeading">' +
      (fresh ? 'Restart the shift?' : 'Leave this shift?') +
      '</h2>' +
      '<p>Your current run will end. Your previous records will stay saved.</p>' +
      '<div class="actions"><button class="secondary" id="cancel">Keep playing</button><button class="primary" id="confirm">' +
      (fresh ? 'Restart' : 'Change map') +
      '</button></div>',
  )
  $('cancel').onclick = () => dismiss()
  $('confirm').onclick = () => newShift(i, endless)
}
function result() {
  finishAt = 0
  const win = run.phase === 'won',
    stars = win ? 3 - run.errors : 0
  const heading = run.endless
    ? 'End of the line'
    : !win
      ? 'Out of hearts'
      : stars === 3
        ? 'Perfect shift!'
        : 'Shift complete!'
  const more = win && index < maps.length - 1
  open(
    'result',
    '<div class="end"><div class="label">' +
      run.map.name +
      '</div><h2 id="modalHeading">' +
      heading +
      '</h2>' +
      (win
        ? '<div class="stars" aria-label="' +
          stars +
          ' stars">' +
          [0, 1, 2]
            .map((i) =>
              i < stars ? icon('star') : '<span style="color:#d5dfda">' + icon('star') + '</span>',
            )
            .join('') +
          '</div>'
        : '') +
      '<p>' +
      (run.endless
        ? 'Personal best · ' + personal(index, 'best') + ' delivered'
        : !win
          ? 'Try pausing to set the switches ahead of each train.'
          : stars === 3
            ? 'Every train reached the right platform.'
            : 'You brought ' + run.good + ' of ' + run.total + ' trains home safely.') +
      '</p>' +
      '<div class="stats"><div><span class="label">Delivered</span>' +
      run.good +
      '</div><div><span class="label">Best streak</span>' +
      run.best +
      '</div></div>' +
      '<div class="actions"><button class="secondary" id="alternate">' +
      (more ? 'Replay' : 'Islands') +
      '</button>' +
      '<button class="primary" id="continue">' +
      (more ? 'Next island' : 'Play again') +
      '</button></div>' +
      (more ? '<button id="all" style="margin-top:16px">All islands</button>' : '') +
      '</div>',
  )
  $('alternate').onclick = () => (more ? newShift() : islands())
  $('continue').onclick = () => newShift(more ? index + 1 : index)
  if ($('all')) $('all').onclick = () => islands()
}
function zoom(next, x, y) {
  scene.zoomAt(next, x, y)
  scene.frame(0)
}
async function expand() {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    $('expand').hidden = true
  }
}
function connect() {
  fillIcons(document)
  audioButton()
  for (const [id, fn] of Object.entries({
    maps: () => islands(),
    help,
    audio: mute,
    expand,
    speed: changeRate,
    play: toggle,
    restart: () => confirmRestart(),
    zoom: () => zoom(scene.zoom * 1.58),
    fit: () => zoom(1),
  }))
    $(id).onclick = fn
  $('expand').hidden = !document.fullscreenEnabled
  document.addEventListener('fullscreenchange', () => {
    const full = !!document.fullscreenElement
    $('expand').innerHTML = icon(full ? 'shrink' : 'expand')
    $('expand').setAttribute('aria-label', full ? 'Exit fullscreen' : 'Enter fullscreen')
  })
  window.addEventListener('pointerdown', () => sound.unlock(), { passive: true })
  document.addEventListener('click', (event) => {
    if (event.detail && !modal.open) event.target.closest('button')?.blur()
  })
  const board = $('board')
  let drag = null
  board.addEventListener('pointerdown', (e) => {
    if (scene.zoom === 1 || e.button !== 0) return
    board.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  })
  board.addEventListener('pointermove', (e) => {
    if (!drag || drag.id !== e.pointerId) return
    scene.move(e.clientX - drag.x, e.clientY - drag.y)
    drag.x = e.clientX
    drag.y = e.clientY
    board.style.cursor = 'grabbing'
  })
  board.addEventListener('lostpointercapture', () => {
    drag = null
    board.style.cursor = scene.zoom === 1 ? 'default' : 'grab'
  })
  board.addEventListener('dblclick', (e) => zoom(scene.zoom === 1 ? 1.8 : 1, e.clientX, e.clientY))
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    sound.unlock()
    if (modal.open) return
    const key = e.key.toLowerCase()
    if (key === ' ' && document.activeElement?.matches('button:focus-visible')) return
    if (key === ' ' || key === 'p') toggle()
    else if (/^[1-4]$/.test(key) && +key <= gateButtons.length) change(+key - 1)
    else if (key === 's') changeRate()
    else if (key === 'm') mute()
    else if (key === 'f') expand()
    else if (key === '?' || key === 'h') help()
    else if (key === 'escape' && run.phase === 'running') toggle()
    else if (key === '+' || key === '=') zoom(scene.zoom * 1.58)
    else if (key === '-') zoom(scene.zoom / 1.58)
    else if (key === '0') zoom(1)
    else return
    e.preventDefault()
  })
  modal.addEventListener('cancel', (e) => {
    e.preventDefault()
    dismiss()
  })
  modal.addEventListener('click', (e) => {
    const b = modal.getBoundingClientRect()
    if (
      e.target === modal &&
      (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
    )
      dismiss()
  })
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && run.phase === 'running') {
      run.toggle()
      controls()
    }
  })
  window.addEventListener('resize', () => {
    scene.fit()
    scene.frame(0)
  })
}

let previous = 0
function animate(now) {
  const dt = Math.max(0, Math.min(0.12, (now - previous) / 1000))
  previous = now
  if (!modal.open && scene.ready) {
    const wasPlaying = run.phase === 'running'
    if (wasPlaying) {
      run.step(dt * rates[speed], onEvent)
      if (feedback && run.time >= feedbackUntil) {
        feedback = ''
        hint()
      }
    }
    if (finishAt && now >= finishAt) result()
    scene.frame(dt)
  }
  requestAnimationFrame(animate)
}
async function init() {
  await document.fonts.ready
  scene = new Scenery($('sea'), $('board'))
  scene.place = place
  connect()
  newShift(0, false)
  await scene.loading
  $('loading').remove()
  requestAnimationFrame(animate)
}
init().catch((err) => {
  console.error(err)
  $('loading').textContent = 'The railway could not load. Open this file in a current browser.'
})
