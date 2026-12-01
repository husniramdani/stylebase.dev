import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { installInteractionSounds } from "../registry/stylebase/lib/sounds"

// The Vue and Svelte versions load as separate chunks. After a deploy, a page opened earlier asks for chunk names
// that no longer exist; reloading picks up the new ones
window.addEventListener("vite:preloadError", () => window.location.reload())

// Quiet until someone turns sounds on with the speaker in the header
installInteractionSounds()

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <App />
    </ThemeProvider>
  </StrictMode>
)
