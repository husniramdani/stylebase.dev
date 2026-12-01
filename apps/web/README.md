# @stylebase/web

stylebase.dev, part of the Stylebase monorepo (see the README at the repo root). The Stylebase shadcn/ui registry: shadcn/ui components built on UI SDK with their own tokens, with Vue (shadcn-vue) and Svelte 5 (shadcn-svelte) versions of every item. The preview site is Vite + React and shows each framework's version.

## Items

| Item | What it installs |
|---|---|
| `style` | The whole design system (`registry:base`): Inter as the main font, Geist Mono for code, colors, radius, shadows, status colors. |
| `fonts` | Plus Jakarta Sans and Geist Pixel as `--sui-font-jakarta` and `--sui-font-pixel`, used with `font-jakarta` and `font-pixel`. Works in any framework. |
| `button` | Primary, secondary, ghost and destructive buttons with icons, sizes and a loading state. |
| `text-field`, `text-area` | Text fields with label, hint, error and a character count. |
| `select` | Pick one option. |
| `checkbox`, `switch`, `segmented-control` | Choices and toggles. |
| `tag-input`, `otp-input` | Several values as chips, and one-time codes. |
| `field`, `input`, `combobox` | UI SDK pieces: a label, description and error around any control, a plain input, and a searchable multi-select. |
| `sounds` | Short, quiet interaction sounds drawn with Web Audio, off until the person turns them on. `lib/sounds.ts`, works in any framework. |
| `skill` | A SKILL.md that teaches coding agents the tokens, components and rules. Installs to `.agents/skills/stylebase/`. |

Each item in the `button` to `tag-input` rows is one file with its CSS inside and needs only React 19.

## Theming

Every value is a `--sui-*` token (short for Stylebase UI), and each one drives the Tailwind class with the same name: `--sui-surface` → `bg-surface`, plus `--sui-font` and `--sui-radius-sm`, `--sui-radius`, `--sui-radius-lg`. shadcn's variables (`--background`, `--primary`, …) read from them. Override tokens in your CSS to theme a project; see stylebase.dev/docs/theming.

The tokens are set in `packages/design/tokens/stylebase.tokens.json`; `pnpm tokens` (at the repo root) writes them into `registry.json` (the `style` item), `src/index.css` for the docs site, and the iOS and Android apps.

## Develop

```bash
pnpm install           # at the repo root, once
pnpm dev:web           # site at http://localhost:5173: home page at /, docs under /docs
pnpm build:web         # the checks + registry:build + typecheck + vite build into apps/web/dist/ (what deploys run)

# in apps/web
pnpm registry:build    # writes public/r/*.json (React), public/r/vue/*.json (Vue) and public/r/svelte/*.json (Svelte)
pnpm lint              # eslint
pnpm check             # fails when a Vue or Svelte version differs from React (see below)
pnpm preview           # serve dist/
```

### Where each framework lives

The React file is the source of truth; Vue and Svelte are ports of it, kept in this repo so one change covers all three.

| | React | Vue | Svelte |
|---|---|---|---|
| Component | `registry/stylebase/ui/<name>.tsx` | `registry/stylebase-vue/ui/<name>/` (`<Name>.vue` + `index.ts`) | `registry/stylebase-svelte/ui/<name>/` (`<name>.svelte` + `index.ts`) |
| Registry list | `registry.json` | `registry-vue.json` | `registry-svelte.json` |
| Demo | `src/demos/<name>.tsx` | `src/demos/vue/<name>.vue` | `src/demos/svelte/<name>.svelte` |

The `style`, `fonts` and `skill` items are defined once in `registry.json`; `scripts/registry-vue.ts` and `scripts/registry-svelte.ts` copy them into the Vue and Svelte registries. Each item's docs are in `src/docs/<name>.json`: a block with `"framework": "react"`, `"vue"` or `"svelte"` shows only for that framework, a block without one for all three. Combobox and Field have hand-written pages in `src/pages/` with an entry per framework.

### Change a component

Make the whole change in one PR, for all three frameworks:

1. Change the React file.
2. Run `pnpm sync-css`. It copies the React file's `const css` into the `<style>` block of each Vue and Svelte version; never edit those blocks by hand.
3. Make the same change to props, behaviour, keyboard and ARIA in the Vue and Svelte versions and their demos.
4. Update `src/docs/<name>.json`: shared text once, and the install and props blocks for each framework.
5. Run `pnpm lint && pnpm build:web`, then check the page with `?framework=vue` and `?framework=svelte`.
6. Add an entry to `src/changelog.ts` when users would notice the change.

### Add a component

Put its file in `registry/stylebase/ui/<name>.tsx` and add it to `registry.json`. Its docs page reads the copy from `src/docs/<name>.json` and the preview from `src/demos/<name>.tsx`; add a page in `src/pages/` and list it in `src/routes.ts` with a path under `/docs`, such as `/docs/components/<name>`. Old root paths such as `/components/<name>` redirect to `/docs` in `vercel.json` and in the app.

Then add the Vue and Svelte versions in the folders above, list them in `registry-vue.json` and `registry-svelte.json`, add their demos, and run `pnpm sync-css` with their `<style>` blocks empty. To ship an item in React first, list it in `notPorted` in `scripts/check-parity.ts` with the frameworks it lacks; the docs show the React version on those frameworks until the port lands.

### What the checks catch

`pnpm check` runs before every build (turbo runs it, with the design checks, ahead of `build`), so a deploy fails when a port has drifted:

- `scripts/sync-css.ts --check`: a Vue or Svelte `<style>` block differs from the React file's CSS.
- `scripts/check-parity.ts`: an item is missing from a port's registry, folder or demos; a port has an item React doesn't; or a docs section has a different number of code, example, props, keys or install blocks for a port than for React.
- `scripts/check-headless.ts`: `package.json` or a registry item depends on Base UI, reka-ui or bits-ui again (UI SDK replaced them). `pnpm lint` also rejects their imports.
- `tsc`: the Combobox and Field pages lack an entry for a framework.

They don't compare props, behaviour or the contents of the props tables: review those against the React file in each PR.

## Use in a project

```bash
# 1. Start a project: Inter, colors, radius and shadows
pnpm dlx shadcn@latest init https://stylebase.dev/r/style.json

# 2. Add the registry once. Keep {name} as written: the CLI fills it in per item
pnpm dlx shadcn@latest registry add @stylebase=https://stylebase.dev/r/{name}.json

# 3. Add components
pnpm dlx shadcn@latest add @stylebase/button @stylebase/text-field @stylebase/fonts
```

In a Vue project, add `"@stylebase": "https://stylebase.dev/r/vue/{name}.json"` under `registries` in `components.json`, then:

```bash
pnpm dlx shadcn-vue@latest add @stylebase/style
pnpm dlx shadcn-vue@latest add @stylebase/button @stylebase/badge
```

In a Svelte 5 project with Tailwind CSS v4, run `pnpm dlx shadcn-svelte@latest init`, then add each item by its URL (shadcn-svelte has no registry namespaces), `style` first:

```bash
pnpm dlx shadcn-svelte@latest add https://stylebase.dev/r/svelte/style.json
pnpm dlx shadcn-svelte@latest add https://stylebase.dev/r/svelte/button.json
```

## Author

Stylebase is made by [husniramdani](https://github.com/husniramdani).
