/// <reference lib="dom" />
// Records how big each state in specs/<name>.states.json is on the web, so the iOS and Android tests can check their
// components against it: within 1pt (iOS) or 1dp (Android) of the web's CSS pixels, at the default text size, light.
//
//   pnpm native-sizes   (after changing a React file, its states or the tokens; needs Chromium:
//                        npx playwright-core install chromium-headless-shell)
//
// It measures the components in packages/design/gallery.html: the React file rendered with its touch-screen css, 350px wide.
// Each sizes file keeps a hash of what it was measured from; `node packages/design/scripts/native-sizes.ts --check` (in
// pnpm check) fails when that changed, without a browser.
import { createHash } from "node:crypto"
import { execFileSync } from "node:child_process"
import { readFileSync, writeFileSync } from "node:fs"
import { pathToFileURL } from "node:url"

import { cssOf } from "./css-of.ts"
import { tailwindItems, tailwindSource } from "./tailwind-of.ts"

// The scripts run from the repo root, whatever directory pnpm starts them in
process.chdir(new URL("../../..", import.meta.url).pathname)

/**
 * The sizes each component is checked on: a text field, a switch and a checkbox fill their row, so only their height
 * counts. Number Ticker, Shimmer Loader and Text Reveal aren't listed: they take their font from the text around them
 */
const dimensions: Record<string, ("width" | "height")[]> = {
  button: ["width", "height"],
  "icon-button": ["width", "height"],
  badge: ["width", "height"],
  "text-field": ["height"],
  switch: ["height"],
  checkbox: ["height"],
  spinner: ["width", "height"],
  skeleton: ["width", "height"],
  avatar: ["width", "height"],
  "text-area": ["height"],
  "segmented-control": ["width", "height"],
  "otp-input": ["height"],
  "tag-input": ["height"],
  "empty-state": ["height"],
  "change-summary": ["height"],
  "reaction-bar": ["width", "height"],
  "progress-tracker": ["height"],
  "thinking-loader": ["width", "height"],
  "comment-thread": ["height"],
  "notification-stack": ["height"],
  "decision-inbox": ["height"],
  "tips-panel": ["height"],
  select: ["height"],
  "dropdown-menu": ["width", "height"],
  "message-actions": ["height"],
  "tool-call-card": ["height"],
  "email-draft": ["height"],
  "smart-recommendation": ["height"],
  "filter-menu": ["height"],
  "profile-menu": ["width", "height"],
  dialog: ["height"],
  popover: ["width", "height"],
  combobox: ["height"],
}

const sizesFile = (component: string) => `packages/design/specs/${component}.web-sizes.json`

/** A hash of everything the sizes come from */
const sourceOf = (component: string) =>
  createHash("sha256")
    // A Tailwind item's look is its files' classes and the site's theme
    .update(tailwindItems[component] ? tailwindSource(component) : cssOf(`apps/web/registry/stylebase/ui/${component}.tsx`))
    .update(readFileSync(`packages/design/specs/${component}.states.json`))
    .update(readFileSync("packages/design/tokens/stylebase.tokens.json"))
    .digest("hex")
    .slice(0, 16)

if (process.argv.includes("--check")) {
  const stale = Object.keys(dimensions).filter((component) => {
    try {
      return JSON.parse(readFileSync(sizesFile(component), "utf8")).source !== sourceOf(component)
    } catch {
      return true
    }
  })
  if (stale.length) {
    console.error(`The web sizes are out of date for ${stale.join(", ")} – run pnpm native-sizes`)
    process.exit(1)
  }
  process.exit(0)
}

execFileSync("node", ["packages/design/scripts/native-gallery.ts"], { stdio: "inherit" })
const { chromium } = await import("playwright-core")
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 })
await page.goto(pathToFileURL("packages/design/gallery.html").href)
await page.evaluate(() => document.fonts.ready)
// A turning spinner has a wider box mid-turn; measure everything at rest
await page.evaluate(() => document.getAnimations().forEach((animation) => animation.cancel()))

for (const [component, dims] of Object.entries(dimensions)) {
  const measured: { state: string; width: number; height: number }[] = await page.$$eval(
    `.stage[data-component="${component}"][data-scheme="light"]`,
    (stages) =>
      stages.map((stage) => {
        // The space it takes in the layout: a control that reaches past its box with negative margins (to keep focus
        // rings clear) counts without them, as its native twin draws its ring without taking room
        const el = stage.firstElementChild!
        const box = el.getBoundingClientRect()
        const cs = getComputedStyle(el)
        const px = (v: string) => parseFloat(v) || 0
        return {
          state: (stage as HTMLElement).dataset.state!,
          width: box.width + px(cs.marginLeft) + px(cs.marginRight),
          height: box.height + px(cs.marginTop) + px(cs.marginBottom),
        }
      })
  )
  const sizes = Object.fromEntries(
    measured.map((m) => [m.state, Object.fromEntries(dims.map((d) => [d, Math.round(m[d] * 100) / 100]))])
  )
  writeFileSync(
    sizesFile(component),
    JSON.stringify(
      {
        $description: `The web size of each state, in CSS px, measured by scripts/native-sizes.ts. The iOS and Android tests fail when theirs differ by more than 1.`,
        source: sourceOf(component),
        sizes,
      },
      null,
      2
    ) + "\n"
  )
  console.log(`wrote ${sizesFile(component)}`)
}
await browser.close()
