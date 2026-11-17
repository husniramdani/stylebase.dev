import { siteConfig } from "@stylebase/web/site.config"
import { defineConfig } from "vite"

// android.stylebase.dev: the docs pages from apps/web, showing the Compose components in this app
export default defineConfig(
  siteConfig({ platform: "android", port: 5175, app: import.meta.dirname })
)
