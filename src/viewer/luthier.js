import { luthierSetup, signalPath } from './luthierConfig.js'
import { pickupName } from '../specifications.js'

const byId = id => document.getElementById(id)

function makeButton(label) {
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = label
  return button
}

// A signal-flow diagram for the mixed output. The two magnetic inputs share
// their controls, while the saddle signal goes through a separate preamp.
function buildDiagram(piezo) {
  const diagram = byId('bench-diagram')
  const x = piezo ? 102 : 150
  diagram.innerHTML = `<svg role="img" aria-label="Pickup paths to mono output" viewBox="0 0 300 166">
    <g data-route="neck" transform="translate(${x-48} 0)">
      <rect x="-42" y="4" width="84" height="28" rx="7"/><text y="22">Neck</text>
      <path d="M0 32V42Q0 48 6 48H48"/>
    </g>
    <g data-route="bridge" transform="translate(${x+48} 0)">
      <rect x="-42" y="4" width="84" height="28" rx="7"/><text y="22">Bridge</text>
      <path d="M0 32V42Q0 48 -6 48H-48"/>
    </g>
    <g data-route="magnetic" transform="translate(${x} 0)">
      <path d="M0 48V64M0 98V110Q0 116 6 116H${150-x}"/>
      <circle cy="48" r="3"/><rect x="-80" y="64" width="160" height="34" rx="8"/>
      <text y="85" id="bench-magnetic"></text>
    </g>
    ${piezo ? `<g data-route="piezo" transform="translate(247 0)">
      <rect x="-42" y="4" width="84" height="28" rx="7"/><text y="22">Piezo</text>
      <path d="M0 32V64M0 98V110Q0 116 -6 116H-97"/>
      <rect x="-46" y="64" width="92" height="34" rx="8"/>
      <text y="85" id="bench-preamp"></text>
    </g>` : ''}
    <g data-route="output" transform="translate(150 0)">
      <circle cy="116" r="3"/><path d="M0 116V132"/>
      <rect x="-60" y="132" width="120" height="30" rx="8"/><text y="152">Mono out</text>
    </g>
  </svg>`
}

export function createLuthierPanel(showView, close) {
  const panel = byId('luthier')
  const toggle = byId('luthier-toggle')
  const handles = byId('luthier-handles')
  const switches = byId('bench-switches')
  const dials = byId('bench-dials')
  const gap = byId('bench-gap')
  const focus = byId('bench-focus')
  const modes = panel.querySelectorAll('[data-mode]')
  let stage, setup, state
  const pins = new Map()
  const sliders = new Map()

  function sync() {
    for (const button of switches.querySelectorAll('button')) {
      button.setAttribute('aria-pressed', state[button.dataset.key] === Number(button.value))
    }
    for (const [key, input] of sliders) {
      const v = state[key]
      input.value = v
      const value = key === 'tremolo' ? (v === 0 ? '0' : v < 0 ? '↓' : '↑') : String(v)
      input.nextElementSibling.textContent = value
      input.setAttribute('aria-valuetext', key === 'tremolo'
        ? (v === 0 ? 'At rest' : (v < 0 ? 'Dip ' : 'Raise ') + Math.abs(v) + '%') : value)
    }
    gap.value = state.separation
    gap.nextElementSibling.textContent = state.separation + '%'
    for (const [key, pin] of pins) {
      const value = state[key]
      const choice = setup.switches.find(item => item.key === key)
      const name = choice ? choice.options[value] : value
      pin.dataset.tip = pin.dataset.label + ' · ' + name
      pin.setAttribute('aria-label', pin.dataset.tip)
      pin.style.setProperty('--angle', choice ? (value - 1) * 90 + 'deg' : (value - 5) * 27 + 'deg')
    }
    const signal = signalPath(state)
    for (const route of panel.querySelectorAll('[data-route]')) {
      route.classList.toggle('live', signal[route.dataset.route])
    }
    byId('bench-magnetic').textContent = `Vol ${state.volume}  ·  Tone ${state.tone}`
    if (setup.pickups.piezo) byId('bench-preamp').textContent = 'Preamp ' + state.piezoVolume
    const active = ['neck', 'bridge', 'piezo'].filter(k => signal[k]).map(k => setup.pickups[k].model)
    byId('bench-output').textContent = active.length ? active.join(' + ') : 'Output muted'
    stage.adjustHardware(state)
  }

  function set(key, value) {
    if (panel.hidden || state[key] === value) return
    state[key] = value
    sync()
  }

  function addPin({ key, label, options }) {
    const pin = makeButton('')
    pin.hidden = true
    pin.dataset.control = key
    pin.dataset.label = label
    pin.className = options ? 'bench-pin lever' : 'bench-pin'
    // The labelled switches and native ranges duplicate these pointer targets
    // for keyboard users, including when the guitar is facing away.
    pin.tabIndex = -1
    let drag = null
    if (!options) {
      pin.onpointerdown = event => {
        if (event.button !== 0 || drag) return
        pin.setPointerCapture(event.pointerId)
        drag = { id: event.pointerId, y: event.clientY, start: state[key], moved: false }
      }
      pin.onpointermove = event => {
        if (drag?.id !== event.pointerId) return
        const steps = Math.round((drag.y - event.clientY) / 9)
        if (steps) drag.moved = true
        if (drag.moved) set(key, Math.max(0, Math.min(10, drag.start + steps)))
      }
      pin.onpointercancel = () => { drag = null }
    }
    pin.onclick = () => {
      if (!drag?.moved) set(key, (state[key] + 1) % (options?.length ?? 11))
      drag = null
    }
    handles.append(pin)
    pins.set(key, pin)
  }

  const masthead = document.querySelector('.masthead')
  const tools = byId('tools')
  const dock = document.querySelector('.bottom-dock')

  function overlapsRect(x, y, rect, pad = 16) {
    return rect.width > 0 && rect.height > 0 &&
      x >= rect.left - pad && x <= rect.right + pad &&
      y >= rect.top - pad && y <= rect.bottom + pad
  }

  function project(points) {
    if (handles.hidden) return
    const blockers = [panel, masthead, tools, dock]
      .filter(el => el && !el.hidden)
      .map(el => el.getBoundingClientRect())
    for (const { key, x, y, visible } of points) {
      const pin = pins.get(key)
      const occluded = blockers.some(rect => overlapsRect(x, y, rect))
      pin.hidden = !visible || occluded || x < 0 || x > innerWidth || y < 0 || y > innerHeight
      if (!pin.hidden) pin.style.transform = `translate3d(${x}px,${y}px,0)`
    }
  }

  function addSlider({ key, label }) {
    const row = document.createElement('label')
    row.className = 'bench-range'
    const input = document.createElement('input')
    input.id = 'dial-' + key
    input.type = 'range'
    input.setAttribute('aria-label', label)
    input.min = 0
    input.max = 10
    if (key === 'tremolo') {
      input.min = -100
      input.max = 100
      const release = () => set(key, 0)
      input.onpointerdown = event => input.setPointerCapture(event.pointerId)
      input.onlostpointercapture = input.onkeyup = input.onblur = release
    }
    input.oninput = () => set(key, input.valueAsNumber)
    const out = document.createElement('output')
    out.htmlFor.add(input.id)
    row.append(label, input, out)
    dials.append(row)
    sliders.set(key, input)
  }

  function changeMode(mode) {
    for (const btn of modes) btn.setAttribute('aria-pressed', mode === btn.dataset.mode)
    for (const key of ['controls', 'wiring', 'exploded']) byId('bench-' + key).hidden = key !== mode
    switches.hidden = handles.hidden = mode === 'exploded'
    state.separation = mode === 'exploded' ? 100 : 0
    panel.querySelector('.bench-scroll').scrollTop = 0
    sync()
    showView(mode === 'exploded' ? 'exploded' : 'body')
  }

  for (const btn of modes) btn.onclick = () => changeMode(btn.dataset.mode)
  byId('luthier-reset').onclick = () => {
    state = { ...setup.initial }
    changeMode('controls')
  }
  byId('luthier-close').onclick = close
  focus.onclick = () => showView(focus.getAttribute('aria-pressed') === 'true' ? 'body' : 'bridge')
  gap.oninput = () => set('separation', gap.valueAsNumber)

  return {
    get open() { return !panel.hidden },
    available(entry) { toggle.hidden = !luthierSetup(entry) },
    cameraChanged(key) {
      focus.setAttribute('aria-pressed', key === 'bridge')
      focus.textContent = key === 'bridge' ? 'Body view' : 'Bridge close-up'
    },
    start(entry, activeStage) {
      setup = luthierSetup(entry)
      if (!setup) return
      stage = activeStage
      state = { ...setup.initial }
      pins.clear()
      sliders.clear()
      switches.replaceChildren()
      dials.replaceChildren()
      handles.replaceChildren()
      byId('bench-title').textContent = entry.name.split(' · ')[0]
      for (const item of setup.switches) {
        const row = document.createElement('div')
        row.className = 'bench-options'
        row.setAttribute('role', 'group')
        row.setAttribute('aria-label', item.label)
        const label = document.createElement('span')
        label.textContent = item.label
        row.append(label)
        item.options.forEach((name, i) => {
          const button = makeButton(name)
          button.value = i
          button.dataset.key = item.key
          button.onclick = () => set(item.key, i)
          row.append(button)
        })
        switches.append(row)
        addPin(item)
      }
      for (const dial of setup.dials) {
        addSlider(dial)
        addPin(dial)
      }
      if ('tremolo' in state) addSlider({ key: 'tremolo', label: 'Tremolo' })
      byId('bench-tip').textContent = 'Drag knobs up or down. Tap a switch to cycle.'
      buildDiagram(Boolean(setup.pickups.piezo))
      const parts = byId('bench-parts')
      parts.replaceChildren()
      for (const [name, text] of [
        ['Neck', pickupName(setup.pickups.neck)], ['Bridge', pickupName(setup.pickups.bridge)],
        ['Hardware', setup.bridge.model], ['Rear', setup.pickups.piezo ? 'Tremolo cover' : 'Control cover']
      ]) {
        const dt = document.createElement('dt'), dd = document.createElement('dd')
        dt.textContent = name
        dd.textContent = text
        parts.append(dt, dd)
      }
      panel.hidden = false
      toggle.setAttribute('aria-expanded', 'true')
      byId('viewer').classList.add('bench-open')
      stage.openLuthier(setup.initial, project)
      changeMode('controls')
      modes[0].focus({ preventScroll: true })
    },
    stop() {
      if (panel.hidden) return
      panel.hidden = handles.hidden = true
      toggle.setAttribute('aria-expanded', 'false')
      byId('viewer').classList.remove('bench-open')
      stage.closeLuthier()
      stage = null
    }
  }
}
