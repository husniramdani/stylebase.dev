import { h, type FunctionalComponent, type VNode } from "vue"

// The Profile Menu's icons: stroke icons at a 1.1 stroke, drawn in the text color

const svg = (children: VNode[]) =>
  h(
    "svg",
    {
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      "stroke-width": "1.1",
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      "aria-hidden": "true",
    },
    children
  )
const path = (d: string) => h("path", { d })
const rect = (x: string, y: string) => h("rect", { x, y, width: "7", height: "7", rx: "1.5" })

export const SettingsIcon: FunctionalComponent = () =>
  svg([
    path(
      "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z"
    ),
    h("circle", { cx: "12", cy: "12", r: "3" }),
  ])

export const LanguageIcon: FunctionalComponent = () =>
  svg([path("m5 8 6 6M4 14l6-6 2-3M2 5h12M7 2h1M22 22l-5-10-5 10M14 18h6")])

export const DocsIcon: FunctionalComponent = () =>
  svg([
    path("M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"),
    path("M14 2v4a2 2 0 0 0 2 2h4M16 13H8M16 17H8M10 9H8"),
  ])

export const AppsIcon: FunctionalComponent = () =>
  svg([rect("3", "3"), rect("3", "14"), rect("14", "14"), path("M17.5 3v7M14 6.5h7")])

export const LogoutIcon: FunctionalComponent = () =>
  svg([path("M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9")])
