import { useSyncExternalStore } from "react"

import { vue } from "@/frameworks/vue"
import { svelte } from "@/frameworks/svelte"

// The frameworks the docs show. React is the original: its sources and demos come from each page as before.
// Every other framework is a port: its own files, demos and install command, for the items it has.

export const frameworks = [
  { id: "react", label: "React" },
  { id: "vue", label: "Vue" },
  { id: "svelte", label: "Svelte" },
] as const

export type Framework = (typeof frameworks)[number]["id"]

/** One file of an item, as shown in the Code and Manual tabs */
export type SourceFile = { file: string; code: string }

/** Mounts a demo into `el` and returns the function that unmounts it */
export type Mount = (el: HTMLElement) => () => void

export type Port = {
  /** Each ported item's files, main file first */
  sources: Record<string, SourceFile[]>
  /** Each ported item's demo */
  demos: Record<string, Mount>
  /** The CLI command that adds an item, e.g. run = "pnpm dlx" */
  addCommand: (name: string, run: string) => string
  /** Where the Manual tab puts an item's files */
  dir: (name: string) => string
  /** npm packages an item needs, for the Manual tab of pages that list them */
  dependencies?: Record<string, string[]>
  /** Items the port's registry takes from registry.json as they are, such as the style and the agent skill */
  shared?: string[]
}

export const ports: Partial<Record<Framework, Port>> = { vue, svelte }

/** The framework an item shows in: the chosen one when the item has it, else React */
export const shownFor = (framework: Framework, name: string): Framework =>
  ports[framework]?.sources[name] ? framework : "react"

export const labelOf = (framework: Framework) =>
  frameworks.find((entry) => entry.id === framework)!.label

// The choice: ?framework= in the URL (a link someone shares), else the reader's last choice, else React

const KEY = "stylebase-framework"
const listeners = new Set<() => void>()

const isFramework = (value: unknown): value is Framework =>
  frameworks.some((entry) => entry.id === value)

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
