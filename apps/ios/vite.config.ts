import { siteConfig } from "@stylebase/web/site.config"
import { defineConfig } from "vite"

// ios.stylebase.dev: the docs pages from apps/web, showing the SwiftUI components in this app
export default defineConfig(
  siteConfig({ platform: "ios", port: 5174, app: import.meta.dirname })
)
