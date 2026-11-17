# Stylebase

One design system, built natively for each platform: React, Vue and Svelte on the web, SwiftUI on iOS and Jetpack Compose on Android. Every platform takes its tokens, component states and sizes from one shared design package, and each one has its own components, docs site and deploy.

| Project | What it is | Site |
|---|---|---|
| [`apps/web`](apps/web) `@stylebase/web` | The React, Vue and Svelte components, their shadcn registries (`/r/`, `/r/vue/`, `/r/svelte/`) and the docs site | stylebase.dev |
| [`apps/ios`](apps/ios) `@stylebase/ios` | The SwiftUI components (Swift package `Stylebase`), their catalog app and snapshot tests | ios.stylebase.dev |
| [`apps/android`](apps/android) `@stylebase/android` | The Compose components (module `stylebase`), their catalog app and snapshot tests | android.stylebase.dev |
| [`packages/design`](packages/design) `@stylebase/design` | The tokens, each component's states and web sizes, and the generators that write them into the apps | – |
| [`packages/config`](packages/config) `@stylebase/config` | Shared TypeScript config | – |

The three docs sites show the same pages from `apps/web/src`; `apps/web/site.config.ts` builds them, and each site picks its own pages and framework. A Web · iOS · Android switcher links them, and the light or dark choice is a cookie on `.stylebase.dev`, so it follows the reader between them.

## Develop

pnpm workspaces and Turborepo, as in construct-x.

```bash
pnpm install
pnpm dev                 # all three sites: web :5173, iOS :5174, Android :5175
pnpm dev:web             # one site (dev:ios, dev:android)
pnpm build               # every site; build:web, build:ios, build:android for one
pnpm check               # the design and parity checks every build runs first
pnpm lint
pnpm typecheck
pnpm tokens              # after changing packages/design/tokens or a React component's css: writes the CSS, Swift and Kotlin
pnpm native-sizes        # after changing a component's states or touch sizes: measures the web sizes (needs Chromium)
pnpm test:ios            # snapshot and 1pt size tests on the iPhone 17 Pro simulator (Xcode)
pnpm test:android        # snapshot and 1dp size tests on the JVM, the catalog build and its tests (Android SDK, JDK 21)
```

`pnpm test:android` needs `JAVA_HOME`, such as Android Studio's: `export JAVA_HOME="/Applications/Android Studio.app/Contents/jbr/Contents/Home"`. To re-record snapshots, run `pnpm test:record` in `apps/ios` or `apps/android`.

## Deploy

Each site is its own Vercel project with its app folder as the Root Directory. Its `vercel.json` builds it with `turbo run build --filter=…` and skips the deploy with `turbo-ignore` when nothing it depends on changed.

The Swift package is read from `Package.swift` at the repo root, which SwiftPM needs; its sources are in `apps/ios/Sources/Stylebase`.

## Author

Stylebase is made by [husniramdani](https://github.com/husniramdani).
