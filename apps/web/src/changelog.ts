// What's new on Stylebase, shown at /docs/changelog. Newest first: add a new entry at the top.
// Entries on the same date are grouped under one heading, in the order written here.
// The first entry's title also fills the home page announcement bar, so keep titles short.
// `items` are docs paths; each shows as a link named after its page. Wrap code in backticks.
export type ChangelogEntry = {
  date: string // YYYY-MM-DD
  title: string
  body: string
  items?: string[]
}

export const changelog: ChangelogEntry[] = [
  {
    date: "2026-11-27",
    title: "Interaction sounds",
    body: "A new `sounds` item adds short, quiet clicks and ticks to buttons, toggles, choices, links and close actions, drawn with Web Audio so there are no audio files. They are off until someone turns them on with the speaker in the header. Add it with `shadcn add @stylebase/sounds` and call `installInteractionSounds()` once; it works with React, Vue and Svelte.",
    items: ["/docs/sounds"],
  },
  {
    date: "2026-11-18",
    title: "Main text color renamed",
    body: "The main text color `--sui-ink` is now `--sui-main`, and its class `text-ink` is now `text-main` (`colors.ink` is `colors.main` on iOS and Android). The old names no longer work: after you update the style, replace them in your own code. Every color value also moved by a step or two, too little to see.",
    items: ["/docs/colors", "/docs/theming"],
  },
  {
    date: "2026-11-13",
    title: "Every item now ships for Vue and Svelte",
    body: "All 58 components, blocks, illustrations and motion effects come in React, Vue and Svelte 5 versions that look and behave the same and read the same tokens. Every docs page has a React, Vue and Svelte switch for the preview, code, install command and props, and links keep your pick with `?framework=vue` or `?framework=svelte`. For Vue, add `@stylebase` to `registries` in `components.json` and run `shadcn-vue add @stylebase/button`. For Svelte, add an item by its URL, such as `shadcn-svelte add https://stylebase.dev/r/svelte/button.json`. The agent skill covers all three.",
    items: [
      "/docs/installation",
      "/docs/components",
      "/docs/illustrations",
      "/docs/using-with-ai",
    ],
  },
  {
    date: "2026-11-13",
    title: "Stylebase launches with 58 open-source items",
    body: "Stylebase is a design system shipped as a shadcn registry and built on Base UI. Add the style, then any item by name, such as `@stylebase/button`. Each item is one source file in your project, with nothing to upgrade. Every item has a live preview you can click and type in, in dark and light.",
    items: ["/docs", "/docs/installation"],
  },
  {
    date: "2026-11-13",
    title: "35 components",
    body: "Interface parts sorted into Actions, Text entry, Choices, Menus & overlays, Feedback, Display and AI & agents. Each page has the code, usage, examples, the API, keyboard support and accessibility notes.",
    items: [
      "/docs/components/button",
      "/docs/components/icon-button",
      "/docs/components/reaction-bar",
      "/docs/components/field",
      "/docs/components/otp-input",
      "/docs/components/tag-input",
      "/docs/components/text-area",
      "/docs/components/text-field",
      "/docs/components/checkbox",
      "/docs/components/combobox",
      "/docs/components/segmented-control",
      "/docs/components/select",
      "/docs/components/switch",
      "/docs/components/dialog",
      "/docs/components/dropdown-menu",
      "/docs/components/filter-menu",
      "/docs/components/popover",
      "/docs/components/profile-menu",
      "/docs/components/tooltip",
      "/docs/components/empty-state",
      "/docs/components/notification-stack",
      "/docs/components/progress-tracker",
      "/docs/components/skeleton",
      "/docs/components/spinner",
      "/docs/components/tips-panel",
      "/docs/components/avatar",
      "/docs/components/badge",
      "/docs/components/change-summary",
      "/docs/components/comment-thread",
      "/docs/components/decision-inbox",
      "/docs/components/email-draft",
      "/docs/components/message-actions",
      "/docs/components/smart-recommendation",
      "/docs/components/thinking-loader",
      "/docs/components/tool-call-card",
    ],
  },
  {
    date: "2026-11-13",
    title: "17 illustrations",
    body: "Animated scenes for landing pages and empty screens, sorted into Integrations & AI, Product features, Pain points and Characters.",
    items: [
      "/docs/illustrations/agent-team",
      "/docs/illustrations/enrichment-orbit",
      "/docs/illustrations/integration-beam",
      "/docs/illustrations/integration-grid",
      "/docs/illustrations/lead-sourcing",
      "/docs/illustrations/logo-cluster",
      "/docs/illustrations/model-wheel",
      "/docs/illustrations/cover-flow",
      "/docs/illustrations/region-dach",
      "/docs/illustrations/layer-stack",
      "/docs/illustrations/side-folder",
      "/docs/illustrations/team-invite",
      "/docs/illustrations/empty-calendar",
      "/docs/illustrations/ghosted-chat",
      "/docs/illustrations/tab-overload",
      "/docs/illustrations/frost-cloud",
      "/docs/illustrations/glow-cloud",
    ],
  },
  {
    date: "2026-11-13",
    title: "Blocks and motion",
    body: "2 page sections and 4 motion effects. All animations stop when your system asks for reduced motion.",
    items: [
      "/docs/blocks/logo-marquee",
      "/docs/blocks/testimonial-wall",
      "/docs/motion/grid-background",
      "/docs/motion/number-ticker",
      "/docs/motion/shimmer-loader",
      "/docs/motion/text-reveal",
    ],
  },
  {
    date: "2026-11-13",
    title: "Design tokens",
    body: "One style item sets colors with a 9-color palette, Inter and Geist Mono, radius and shadows as plain CSS variables such as `--sui-ink`, for light and dark. Change them in one place and every item follows.",
    items: [
      "/docs/colors",
      "/docs/typography",
      "/docs/radius",
      "/docs/shadows",
      "/docs/theming",
    ],
  },
  {
    date: "2026-11-13",
    title: "Guides for accessibility and AI",
    body: "Learn what the components handle for accessibility, and let your coding agent find and use them through the MCP server and an agent skill.",
    items: ["/docs/accessibility", "/docs/using-with-ai", "/docs/agent-skills"],
  },
]
