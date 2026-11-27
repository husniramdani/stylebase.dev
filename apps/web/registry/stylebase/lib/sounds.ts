// Stylebase interaction sounds: short, quiet clicks and ticks drawn with Web Audio, so there are no audio files to
// ship. Works with any framework. Sounds are off until the person turns them on; the choice is kept in localStorage.
//
//   installInteractionSounds()   // once, at startup: plays a sound when someone clicks a control
//   setSoundsEnabled(true)       // from your sound toggle
//
// Each control picks a sound from its role and label (see soundFor). Set data-sound="press|tick|release|page|pulse"
// to choose one, data-sound="none" to keep one control quiet, and data-sound-silent on a container to keep all of
// its controls quiet.

export type SoundName = "press" | "tick" | "release" | "page" | "pulse"

type Layer = {
  wave: OscillatorType | "noise"
  // Hz; a pair glides from the first to the second
  frequency?: number | [number, number]
  filter?: { type: BiquadFilterType; frequency: number; q?: number }
  attack: number // seconds
  decay: number // seconds
  gain: number
}

const sounds: Record<SoundName, Layer[]> = {
  // A soft tap, for buttons and menu items
  press: [
    {
      wave: "noise",
      filter: { type: "bandpass", frequency: 3200, q: 0.8 },
      attack: 0.0004,
      decay: 0.008,
      gain: 0.12,
    },
    {
      wave: "sine",
      frequency: [600, 540],
      attack: 0.0006,
      decay: 0.02,
      gain: 0.22,
    },
  ],
  // A dry tick, for switches, checkboxes, tabs, segments and options
  tick: [
    {
      wave: "triangle",
      frequency: 1900,
      filter: { type: "bandpass", frequency: 2400, q: 1.4 },
      attack: 0.0004,
      decay: 0.024,
      gain: 0.3,
    },
  ],
  // A muted puff, for close, dismiss, remove and cancel
  release: [
    {
      wave: "noise",
      filter: { type: "lowpass", frequency: 1400, q: 0.7 },
      attack: 0.001,
      decay: 0.05,
      gain: 0.3,
    },
  ],
  // A short rising note, for links that open another page
  page: [
    {
      wave: "sine",
      frequency: [440, 620],
      attack: 0.002,
      decay: 0.1,
      gain: 0.3,
    },
  ],
  // A rounder note, for send, save, submit and other confirming actions
  pulse: [
    {
      wave: "sine",
      frequency: 330,
      filter: { type: "lowpass", frequency: 2000 },
      attack: 0.002,
      decay: 0.13,
      gain: 0.42,
    },
    { wave: "sine", frequency: 660, attack: 0.002, decay: 0.06, gain: 0.08 },
  ],
}

const STORAGE_KEY = "stylebase-sounds"
const CHANGE_EVENT = "stylebase-sounds-change"
// Quiet overall: these sit under the interface, not on top of it
const VOLUME = 0.3

let context: AudioContext | null = null
let master: GainNode | null = null
let noise: AudioBuffer | null = null
let lastPlayed = 0

function audio() {
  if (!context || context.state === "closed") {
    context = new AudioContext({ latencyHint: "interactive" })
    master = context.createGain()
    master.gain.value = VOLUME
    master.connect(context.destination)
    noise = null
  }
  if (context.state === "suspended") void context.resume()
  return { context, master: master! }
}

function noiseBuffer(ctx: AudioContext) {
  if (!noise) {
    noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.2), ctx.sampleRate)
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  }
  return noise
}

/** Plays one sound now, whether or not sounds are turned on. Call it from a user gesture. */
export function playSound(name: SoundName) {
  if (typeof AudioContext === "undefined") return
  const { context: ctx, master: out } = audio()
  const start = ctx.currentTime + 0.002

  for (const layer of sounds[name]) {
    const end = start + layer.attack + layer.decay
    let source: AudioScheduledSourceNode
    if (layer.wave === "noise") {
      const buffer = ctx.createBufferSource()
      buffer.buffer = noiseBuffer(ctx)
      source = buffer
    } else {
      const osc = ctx.createOscillator()
      osc.type = layer.wave
      const [from, to] = [layer.frequency ?? 440].flat()
      osc.frequency.setValueAtTime(from, start)
      if (to) osc.frequency.exponentialRampToValueAtTime(to, end)
      source = osc
    }

    const envelope = ctx.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(layer.gain, start + layer.attack)
    envelope.gain.exponentialRampToValueAtTime(0.0001, end)

    let node: AudioNode = source
    if (layer.filter) {
      const filter = ctx.createBiquadFilter()
      filter.type = layer.filter.type
      filter.frequency.value = layer.filter.frequency
      if (layer.filter.q) filter.Q.value = layer.filter.q
      node.connect(filter)
      node = filter
    }
    node.connect(envelope)
    envelope.connect(out)
    source.start(start)
    source.stop(end + 0.02)
  }
}

/** Whether interaction sounds are on. Off until someone turns them on. */
export function getSoundsEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "on"
  } catch {
    return false
  }
}

export function setSoundsEnabled(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off")
  } catch {
    // Private mode: the choice lasts for this page only
  }
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT, { detail: on }))
}

/** Calls back when sounds are turned on or off, in this tab or another. Returns a function that stops it. */
export function onSoundsChange(callback: (on: boolean) => void) {
  const changed = () => callback(getSoundsEnabled())
  const stored = (event: StorageEvent) => event.key === STORAGE_KEY && changed()
  window.addEventListener(CHANGE_EVENT, changed)
  window.addEventListener("storage", stored)
  return () => {
    window.removeEventListener(CHANGE_EVENT, changed)
    window.removeEventListener("storage", stored)
  }
}

const CONTROL =
  "button, a[href], summary, select, input[type='checkbox'], input[type='radio'], input[type='button'], input[type='submit'], [role='button'], [role='checkbox'], [role='radio'], [role='switch'], [role='tab'], [role='option'], [role='menuitem'], [role='menuitemcheckbox'], [role='menuitemradio'], [data-sound]"
const CHOICE =
  "input[type='checkbox'], input[type='radio'], select, [role='checkbox'], [role='radio'], [role='switch'], [role='tab'], [role='option'], [role='menuitemcheckbox'], [role='menuitemradio'], [aria-pressed]"
const DISMISS = /\b(close|dismiss|remove|delete|cancel|clear|collapse)\b/i
const CONFIRM = /\b(send|save|submit|confirm|create|invite|apply|publish)\b/i

/** The sound a control makes when clicked, or null for none */
export function soundFor(control: Element): SoundName | null {
  const chosen = control.getAttribute("data-sound")
  if (chosen === "none") return null
  if (chosen && chosen in sounds) return chosen as SoundName
  const label = `${control.getAttribute("aria-label") ?? ""} ${control.textContent ?? ""}`
  if (DISMISS.test(label)) return "release"
  if (control.matches(CHOICE)) return "tick"
  if (control.matches("a[href]")) return "page"
  if (control.matches("[type='submit']") || CONFIRM.test(label)) return "pulse"
  return "press"
}

/**
 * Plays a sound when someone clicks or presses a control inside root, while sounds are on. Typing and focusing a
 * text field stay quiet. Returns a function that removes it.
 */
export function installInteractionSounds(
  root: Document | HTMLElement = document
) {
  let enabled = getSoundsEnabled()
  const stop = onSoundsChange((on) => (enabled = on))

  const click = (event: Event) => {
    if (!enabled || document.hidden || !(event.target instanceof Element))
      return
    const control = event.target.closest(CONTROL)
    if (!control || control.closest("[data-sound-silent]")) return
    if (control.matches(":disabled, [aria-disabled='true']")) return
    const sound = soundFor(control)
    // A label click also clicks its input: play once
    const now = performance.now()
    if (!sound || now - lastPlayed < 40) return
    lastPlayed = now
    playSound(sound)
  }

  root.addEventListener("click", click, true)
  return () => {
    root.removeEventListener("click", click, true)
    stop()
  }
}
