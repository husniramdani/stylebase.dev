import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import vue from "@vitejs/plugin-vue"
import { svelte } from "@sveltejs/vite-plugin-svelte"
import type { Plugin, UserConfig } from "vite"

// The docs site's Vite config, shared by the three sites: this one (stylebase.dev) and apps/ios and apps/android
// (ios.stylebase.dev, android.stylebase.dev). Every site builds this app's pages, with this folder as the root, so
// imports, Tailwind's class scan and the icons work the same; `platform` picks which pages and which framework a site
// shows, and the iOS and Android sites write to their own dist. Each site is its own build and deploy.

const web = import.meta.dirname

const sites = {
  web: undefined,
  ios: {
    title: "Stylebase for iOS",
    description:
      "Stylebase for iOS: SwiftUI components with the same tokens, sizes and states as the web, built for VoiceOver and Dynamic Type.",
  },
  android: {
    title: "Stylebase for Android",
    description:
      "Stylebase for Android: Compose components with the same tokens, sizes and states as the web, built for TalkBack and large font sizes.",
  },
}

/** index.html with the site's own title and description */
const pageMeta = (site: { title: string; description: string }): Plugin => ({
  name: "stylebase-site-meta",
  transformIndexHtml: (html) =>
    html
      .replace(/<title>.*<\/title>/, `<title>${site.title}</title>`)
      .replace(
        /(<meta\s+name="description"\s+content=")[^"]*"/,
        `$1${site.description}"`
      ),
})

export function siteConfig({
  platform,
  port,
  app = web,
}: {
  platform: keyof typeof sites
  /** The dev server port, the same as src/platform.ts lists, so the site switcher works locally */
  port: number
  /** The app the site belongs to: its dist and Vite cache go there */
  app?: string
}): UserConfig {
  const site = sites[platform]
  return {
    root: web,
    plugins: [
      react(),
      vue(),
      svelte(),
      tailwindcss(),
      ...(site ? [pageMeta(site)] : []),
    ],
    resolve: {
      alias: {
        "@": resolve(web, "src"),
      },
    },
    define: site
      ? { "import.meta.env.VITE_PLATFORM": JSON.stringify(platform) }
      : {},
    cacheDir: resolve(app, "node_modules/.vite"),
    build: { outDir: resolve(app, "dist"), emptyOutDir: true },
    server: { port, strictPort: true },
    preview: { port, strictPort: true },
  }
}
