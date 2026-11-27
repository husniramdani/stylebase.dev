---
name: stylebase
description: Build UI with the Stylebase design system, a shadcn-style registry for React, Vue and Svelte. Use when adding or styling components, forms, colors, typography, radius or shadows in a project that installed the Stylebase style.
---

# Stylebase

Stylebase is a shadcn-style registry of components on shared CSS tokens. Docs: https://stylebase.dev/docs. Each item has
a page with examples and props, such as https://stylebase.dev/docs/components/button. Add `?framework=vue` or
`?framework=svelte` to see that version of a page.

## Install components

Check which framework the project uses (`package.json`), then install with that framework's CLI. Item names are the
same in every framework.

### React (shadcn/ui, on UI SDK where an item needs it)

`components.json` registers the namespace:

```json
{ "registries": { "@stylebase": "https://stylebase.dev/r/{name}.json" } }
```

Add items with `pnpm dlx shadcn@latest add @stylebase/<name>` (or npx). Each item is one file in `components/ui/`,
such as `components/ui/button.tsx`.

### Vue (shadcn-vue, on UI SDK where an item needs it)

`components.json` registers the namespace:

```json
{ "registries": { "@stylebase": "https://stylebase.dev/r/vue/{name}.json" } }
```

Add items with `pnpm dlx shadcn-vue@latest add @stylebase/<name>` (or npx). Each item is a folder in `components/ui/`
with its `.vue` files and an `index.ts`; import from the folder: `import { Button } from "@/components/ui/button"`.
Controls bind their value with `v-model`, callbacks are emits (`@update:…`), and parts the React version takes as
render props are scoped slots, such as `<ComboboxList v-slot="{ item }">`.

### Svelte (shadcn-svelte, Svelte 5)

shadcn-svelte has no registry namespaces, so add each item by its URL:
`pnpm dlx shadcn-svelte@latest add https://stylebase.dev/r/svelte/<name>.json` (or npx). Add `style` first. Each item is
a folder in `src/lib/components/ui/` with its `.svelte` files and an `index.ts`; import from the folder:
`import { Button } from "$lib/components/ui/button/index.js"`. Controls bind their value with `bind:value` (or
`bind:checked`, `bind:open`), callbacks are props such as `onValueChange`, `class` replaces `className`, and parts the
React version takes as React nodes or render props are snippets.

## Items

Before writing a control by hand, check whether an item covers it. Read the installed file before changing it.

- Actions: button, icon-button, reaction-bar
- Text entry: field, input, otp-input, tag-input, text-area, text-field
- Choices: checkbox, combobox, segmented-control, select, switch
- Menus and overlays: dialog, dropdown-menu, filter-menu, popover, profile-menu, tooltip
- Feedback: empty-state, notification-stack, progress-tracker, skeleton, spinner, tips-panel
- Display: avatar, badge, change-summary
- AI and agents: comment-thread, decision-inbox, email-draft, matrix-orb, message-actions,
  smart-recommendation, thinking-loader, tool-call-card
- Blocks: logo-marquee, testimonial-wall
- Illustrations: agent-team, enrichment-orbit, integration-beam, integration-grid, lead-sourcing, logo-cluster,
  model-wheel, cover-flow, region-dach, layer-stack, side-folder, team-invite, empty-calendar, ghosted-chat,
  tab-overload, frost-cloud, glow-cloud
- Motion: grid-background, number-ticker, shimmer-loader, text-reveal
- Shared: style (the tokens), fonts

## Rules

- Use semantic tokens as Tailwind classes, never raw colors:
  `bg-background`, `bg-surface`, `bg-subtle`, `bg-overlay`, `text-main`,
  `text-muted`, `text-placeholder`, `bg-primary text-on-primary`.
  `text-muted` is the quiet text color; for a quiet fill use `bg-subtle`.
- Status: text in `text-danger`, `text-warning`, `text-success`, `text-info`,
  on the matching soft fill `bg-danger-soft`, `bg-warning-soft`, `bg-success-soft`, `bg-info-soft`.
- Edges are shadows, not borders: `shadow-card` for cards and fields,
  `shadow-card-hover` on hover, `shadow-card-focus` on focus, `shadow-popover` for floating layers.
  Use `border` (hairline) only for dividers inside a surface.
- Radius: `rounded-lg` (`--sui-radius`, 7px) for controls, `rounded-xl` (`--sui-radius-lg`, 10px) for cards and menus,
  `rounded-sm` (`--sui-radius-sm`, 5px) for chips.
- Text: Inter via `font-sans`, Geist Mono via `font-mono` for code, keys and IDs, 13px body (`text-[13px]`), `text-xs` for hints,
  `font-medium` for labels. Optional fonts from the fonts item: `font-jakarta`, `font-pixel`.
- To change the theme, override `--sui-*` tokens in CSS, never shadcn's variables
  directly. Each `--sui-X` drives the class `X`: `--sui-surface` is `bg-surface`,
  `--sui-primary` is `bg-primary`. Also `--sui-font` and the three radius tokens above.
  The tokens are the same in every framework.
- Dark mode is the `.dark` class on `<html>`. Tokens switch on their own; do not add `dark:` color overrides.
- Wrap form controls in `Field` with `FieldLabel`, and `FieldDescription` or `FieldError`, so
  labels and errors are linked to the control.
- Keep keyboard focus visible: do not remove `focus-visible` rings from components.
