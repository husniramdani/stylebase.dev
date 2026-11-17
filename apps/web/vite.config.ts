import { defineConfig } from "vite"

import { siteConfig } from "./site.config.ts"

// https://vite.dev/config/
export default defineConfig(siteConfig({ platform: "web", port: 5173 }))
