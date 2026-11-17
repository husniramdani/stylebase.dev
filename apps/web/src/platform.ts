// Stylebase has a docs site per platform, each its own build and deploy: stylebase.dev (web), ios.stylebase.dev
// (SwiftUI) and android.stylebase.dev (Compose). Each site's vite.config sets VITE_PLATFORM; the web site leaves it out.

export type Platform = "web" | "ios" | "android"

export const platforms: {
  id: Platform
  label: string
  host: string
  /** The site's dev server port, so the switcher works locally too */
  port: number
}[] = [
  { id: "web", label: "Web", host: "stylebase.dev", port: 5173 },
  { id: "ios", label: "iOS", host: "ios.stylebase.dev", port: 5174 },
  {
    id: "android",
    label: "Android",
    host: "android.stylebase.dev",
    port: 5175,
  },
]

export const platform: Platform =
  (import.meta.env.VITE_PLATFORM as Platform | undefined) ?? "web"

/** The site's label, for titles: "iOS", "Android", or none on the web */
export const platformLabel =
  platform === "web"
    ? undefined
    : platforms.find((p) => p.id === platform)!.label

/** A page on another platform's site: its production domain, or its dev server while developing */
export function platformUrl(target: Platform, path: string) {
  const site = platforms.find((p) => p.id === target)!
  return import.meta.env.DEV
    ? `http://localhost:${site.port}${path}`
    : `https://${site.host}${path}`
}
