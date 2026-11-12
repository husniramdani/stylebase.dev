# design-system

The Spindyzel shadcn/ui registry: shadcn/ui on Base UI with its own tokens. The preview site is Vite + React.

## Items

| Item | What it installs |
|---|---|
| `style` | The whole design system (`registry:base`): Base UI (`base-nova`), Inter as the main font, Geist Mono for code, colors, radius, shadows, status colors. |
| `fonts` | Plus Jakarta Sans and Geist Pixel as `--sui-font-jakarta` and `--sui-font-pixel`, used with `font-jakarta` and `font-pixel`. Works in any framework. |
| `button` | Button in six variants and four sizes, with icons before, after or on their own. |
| `field` | Label, description and error around any control. |
| `input`, `textarea` | Text fields. |
| `select`, `combobox` | Pick from a list; combobox is searchable and supports multiple. |
| `checkbox`, `switch`, `segmented-control` | Choices and toggles. |
| `tag-input`, `otp-field` | Free-form tags and one-time codes. |
| `skill` | A SKILL.md that teaches coding agents the tokens, components and rules. Installs to `.agents/skills/spindyzel/`. |

## Theming

Every value is a `--sui-*` token (short for Stylebase UI), and each one drives the Tailwind class with the same name: `--sui-surface` → `bg-surface`, plus `--sui-font` and `--sui-radius-sm`, `--sui-radius`, `--sui-radius-lg`. shadcn's variables (`--background`, `--primary`, …) read from them. Override tokens in your CSS to theme a project; see stylebase.dev/docs/theming.

The tokens are defined in `registry.json` (the `style` item) and mirrored in `src/index.css` for the docs site.

## Develop

```bash
pnpm install
pnpm dev               # docs site at http://localhost:5173
pnpm registry:build    # writes public/r/*.json
pnpm build             # registry:build + typecheck + vite build into dist/ (what deploys run)
pnpm preview           # serve dist/
```

Add a component: put the file in `registry/spindyzel/ui/`, add an item to `registry.json`, then add a page in `src/pages/` and list it in `src/routes.ts`. The page's title, description and install command come from `registry.json`.

## Use in a project

```bash
# 1. Start a project: Base UI, Inter, colors, radius and shadows
pnpm dlx shadcn@latest init https://stylebase.dev/r/style.json

# 2. Add the registry once. Keep {name} as written: the CLI fills it in per item
pnpm dlx shadcn@latest registry add @spindyzel=https://stylebase.dev/r/{name}.json

# 3. Add components
pnpm dlx shadcn@latest add @spindyzel/button @spindyzel/input @spindyzel/fonts
```
