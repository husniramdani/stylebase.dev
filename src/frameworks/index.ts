import { useEffect, useSyncExternalStore } from "react"

import { vue } from "@/frameworks/vue"
import { svelte } from "@/frameworks/svelte"
import { compose, swiftui } from "@/frameworks/native"
import { platform } from "@/platform"

// The frameworks the docs show. React is the original: its sources and demos come from each page as before.
// Every other framework is a port: its own files, demos and install command, for the items it has.

export const frameworks = [
  { id: "react", label: "React" },
  { id: "vue", label: "Vue" },
  { id: "svelte", label: "Svelte" },
  { id: "swiftui", label: "SwiftUI" },
  { id: "compose", label: "Compose" },
] as const

export type Framework = (typeof frameworks)[number]["id"]

/** iOS and Android: their pages show the snapshot images of each state in place of a live demo */
export type NativeFramework = "swiftui" | "compose"
export type WebFramework = Exclude<Framework, NativeFramework>
export const isNative = (framework: Framework): framework is NativeFramework =>
  framework === "swiftui" || framework === "compose"

/** The frameworks this site switches between: React · Vue · Svelte on the web, none on ios. and android. */
export const switchable = frameworks.filter(
  (entry) => platform === "web" && !isNative(entry.id)
)

/** The one framework an iOS or Android site shows */
const fixed: Framework | undefined =
  platform === "ios"
    ? "swiftui"
    : platform === "android"
      ? "compose"
      : undefined

/** One state of a native component, from specs/<name>.states.json, as its snapshot images */
export type NativeShot = {
  state: string
  /** Image URLs by scheme and text size, e.g. "dark-large" */
  images: Record<`${"light" | "dark"}-${"default" | "large"}`, string>
}

/** One file of an item, as shown in the Code and Manual tabs */
export type SourceFile = { file: string; code: string }

/** Mounts a demo into `el` and returns the function that unmounts it */
export type Mount = (el: HTMLElement) => () => void

/** A port's files and demos, with its framework runtime: a chunk that loads the first time a page needs it */
export type PortFiles = {
  /** Each ported item's files, main file first */
  sources: Record<string, SourceFile[]>
  /** Each ported item's demo */
  demos: Record<string, Mount>
  /** A native port's snapshot images of each item, in place of a demo */
  shots?: Record<string, NativeShot[]>
}

export type Port = {
  /** The items the port has, from its registry manifest */
  items: string[]
  load: () => Promise<PortFiles>
  /** The command or package line that adds an item, e.g. run = "pnpm dlx"; none while a port only installs by copying */
  addCommand?: (name: string, run: string) => string
  /** Where the Manual tab puts an item's files */
  dir: (name: string) => string
  /** What else the Manual tab says, e.g. the fonts a native port needs */
  manualNote?: string
  /** npm packages an item needs, for the Manual tab of pages that list them */
  dependencies?: Record<string, string[]>
  /** Items the port's registry takes from registry.json as they are, such as the style and the agent skill */
  shared?: string[]
}

export const ports: Partial<Record<Framework, Port>> = {
  vue,
  svelte,
  swiftui,
  compose,
}

/** The framework an item shows in: the chosen one when the item has it, else React */
export const shownFor = (framework: Framework, name: string): Framework =>
  ports[framework]?.items.includes(name) ? framework : "react"

// Each port's files once loaded; usePortFiles starts the load and returns undefined until it lands

const loaded: Partial<Record<Framework, PortFiles>> = {}
const loadListeners = new Set<() => void>()

function subscribeLoaded(onChange: () => void) {
  loadListeners.add(onChange)
  return () => {
    loadListeners.delete(onChange)
  }
}

export function usePortFiles(framework: Framework) {
  const files = useSyncExternalStore(subscribeLoaded, () => loaded[framework])
  useEffect(() => {
    const port = ports[framework]
    if (!port || loaded[framework]) return
    // import() runs a chunk once, so pages that ask at the same time share the load
    void port.load().then((result) => {
      loaded[framework] = result
      loadListeners.forEach((listener) => listener())
    })
  }, [framework])
  return files
}

export const labelOf = (framework: Framework) =>
  frameworks.find((entry) => entry.id === framework)!.label

// The choice: on ios. and android. their framework; on the web ?framework= in the URL (a link someone shares), else
// the reader's last choice, else React

const KEY = "stylebase-framework"
const listeners = new Set<() => void>()

const isFramework = (value: unknown): value is Framework =>
  switchable.some((entry) => entry.id === value)

function saved() {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

function save(framework: Framework) {
  try {
    localStorage.setItem(KEY, framework)
  } catch {
    // Private mode: the choice lasts until the page closes
  }
}

function read(): Framework {
  if (fixed) return fixed
  const param = new URLSearchParams(window.location.search).get("framework")
  if (isFramework(param)) {
    // A shared link's choice carries on to the next page the reader opens
    if (saved() !== param) save(param)
    return param
  }
  const stored = saved()
  return isFramework(stored) ? stored : "react"
}

function subscribe(onChange: () => void) {
  listeners.add(onChange)
  window.addEventListener("popstate", onChange)
  return () => {
    listeners.delete(onChange)
    window.removeEventListener("popstate", onChange)
  }
}

export function setFramework(framework: Framework) {
  save(framework)
  const url = new URL(window.location.href)
  if (framework === "react") url.searchParams.delete("framework")
  else url.searchParams.set("framework", framework)
  window.history.replaceState(window.history.state, "", url)
  listeners.forEach((listener) => listener())
}

export function useFramework() {
  return useSyncExternalStore(subscribe, read)
}
