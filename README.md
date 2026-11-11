# design-system

The Spindyzel shadcn/ui registry: shadcn/ui on Base UI with its own tokens. The preview site is Vite + React.

## Items

| Item | What it installs |
|---|---|
| `style` | The whole design system (`registry:base`): Base UI (`base-nova`), Inter as the main font, colors, radius, shadows, status colors. |
| `fonts` | Plus Jakarta Sans and Geist Pixel as `font-jakarta` and `font-pixel`, plus the system monospace stack as `font-mono`. Works in any framework. |
| `button` | Button with the Spindyzel look. |

## Develop

```bash
pnpm install
pnpm dev               # preview at http://localhost:5173
pnpm registry:build    # writes public/r/*.json
pnpm build             # registry:build + typecheck + vite build into dist/ (what deploys run)
pnpm preview           # serve dist/
```

Add a component: put the file in `registry/spindyzel/`, add an item to `registry.json`, and render it in `src/App.tsx`.

## Use in a project

```bash
# new project
pnpm dlx shadcn@latest init https://<your-domain>/r/style.json

# then add the namespace once and install items
pnpm dlx shadcn@latest registry add @spindyzel=https://<your-domain>/r/{name}.json
pnpm dlx shadcn@latest add @spindyzel/fonts @spindyzel/button
```
