# design-system

The Stylebase shadcn/ui registry: shadcn/ui on Base UI with its own tokens. The preview site is Vite + React.

## Items

| Item | What it installs |
|---|---|
| `style` | The whole design system (`registry:base`): Base UI (`base-nova`), Inter as the main font, Geist Mono for code, colors, radius, shadows, status colors. |
| `fonts` | Plus Jakarta Sans and Geist Pixel as `--sui-font-jakarta` and `--sui-font-pixel`, used with `font-jakarta` and `font-pixel`. Works in any framework. |
| `button` | Primary, secondary, ghost and destructive buttons with icons, sizes and a loading state. |
| `text-field`, `text-area` | Text fields with label, hint, error and a character count. |
| `select` | Pick one option. |
| `checkbox`, `switch`, `segmented-control` | Choices and toggles. |
| `tag-input`, `otp-input` | Several values as chips, and one-time codes. |
| `field`, `input`, `combobox` | Base UI pieces: a label, description and error around any control, a plain input, and a searchable multi-select. |
| `skill` | A SKILL.md that teaches coding agents the tokens, components and rules. Installs to `.agents/skills/stylebase/`. |

Each item in the `button` to `tag-input` rows is one file with its CSS inside and needs only React 19.

## Theming

Every value is a `--sui-*` token (short for Stylebase UI), and each one drives the Tailwind class with the same name: `--sui-surface` → `bg-surface`, plus `--sui-font` and `--sui-radius-sm`, `--sui-radius`, `--sui-radius-lg`. shadcn's variables (`--background`, `--primary`, …) read from them. Override tokens in your CSS to theme a project; see stylebase.dev/docs/theming.

The tokens are defined in `registry.json` (the `style` item) and mirrored in `src/index.css` for the docs site.

## Develop

```bash
pnpm install
pnpm dev               # site at http://localhost:5173: home page at /, docs under /docs
pnpm registry:build    # writes public/r/*.json (React) and public/r/vue/*.json (Vue)
pnpm build             # registry:build + typecheck + vite build into dist/ (what deploys run)
pnpm preview           # serve dist/
```

Add a component: put its file in `registry/stylebase/ui/<name>.tsx` and add it to `registry.json`. Its docs page reads the copy from `src/docs/<name>.json` and the preview from `src/demos/<name>.tsx`; add a page in `src/pages/` and list it in `src/routes.ts` with a path under `/docs`, such as `/docs/components/<name>`. Old root paths such as `/components/<name>` redirect to `/docs` in `vercel.json` and in the app.

Add a Vue version: put it in `registry/stylebase-vue/ui/<name>/` (`<Name>.vue` plus `index.ts`), list it in `registry-vue.json`, and add its demo as `src/demos/vue/<name>.vue`. Leave its `<style>` block empty and run `pnpm sync-css`: it copies the CSS from the React file, which stays the source of truth, and `pnpm lint` fails when a copy drifts. In `src/docs/<name>.json`, a block with `"framework": "react"` or `"vue"` shows only for that framework.

## Use in a project

```bash
# 1. Start a project: Base UI, Inter, colors, radius and shadows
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

## Author

Stylebase is made by [husniramdani](https://github.com/husniramdani).
