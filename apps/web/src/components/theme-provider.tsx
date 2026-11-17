import * as React from "react"

type Theme = "dark" | "light"

type ThemeProviderProps = {
  children: React.ReactNode
  disableTransitionOnChange?: boolean
}

type ThemeProviderState = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

const ThemeProviderContext = React.createContext<
  ThemeProviderState | undefined
>(undefined)

function disableTransitionsTemporarily() {
  const style = document.createElement("style")
  style.appendChild(
    document.createTextNode(
      "*,*::before,*::after{-webkit-transition:none!important;transition:none!important}"
    )
  )
  document.head.appendChild(style)

  return () => {
    window.getComputedStyle(document.body)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        style.remove()
      })
    })
  }
}

function isEditableTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false
  }

  if (target.isContentEditable) {
    return true
  }

  const editableParent = target.closest(
    "input, textarea, select, [contenteditable='true']"
  )
  if (editableParent) {
    return true
  }

  return false
}

const STORAGE_KEY = "theme"

// The pick lives in a cookie on .stylebase.dev, so it follows the reader between the web, iOS and Android sites.
// Picks saved in localStorage before then still count.
const savedTheme = (): Theme =>
  /(?:^|; )theme=light(?:;|$)/.test(document.cookie) ||
  (!/(?:^|; )theme=/.test(document.cookie) &&
    localStorage.getItem(STORAGE_KEY) === "light")
    ? "light"
    : "dark"

function saveTheme(theme: Theme) {
  const domain = /(^|\.)stylebase\.dev$/.test(location.hostname)
    ? "; domain=stylebase.dev"
    : ""
  document.cookie = `${STORAGE_KEY}=${theme}; path=/; max-age=31536000; samesite=lax${domain}`
  localStorage.setItem(STORAGE_KEY, theme)
}

// Dark by default, whatever the system setting; a light pick is remembered.
// index.html applies the saved pick before paint so there is no flash.
export function ThemeProvider({
  children,
  disableTransitionOnChange = true,
  ...props
}: ThemeProviderProps) {
  const [theme, setTheme] = React.useState<Theme>(savedTheme)

  React.useEffect(() => {
    saveTheme(theme)
    const root = document.documentElement
    const restoreTransitions = disableTransitionOnChange
      ? disableTransitionsTemporarily()
      : null

    root.classList.remove("light", "dark")
    root.classList.add(theme)

    if (restoreTransitions) {
      restoreTransitions()
    }
  }, [theme, disableTransitionOnChange])

  React.useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) {
        return
      }

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return
      }

      if (isEditableTarget(event.target)) {
        return
      }

      if (event.key.toLowerCase() !== "d") {
        return
      }

      setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"))
    }

    window.addEventListener("keydown", handleKeyDown)

    return () => {
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [])

  const value = React.useMemo(() => ({ theme, setTheme }), [theme])

  return (
    <ThemeProviderContext.Provider {...props} value={value}>
      {children}
    </ThemeProviderContext.Provider>
  )
}

export const useTheme = () => {
  const context = React.useContext(ThemeProviderContext)

  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider")
  }

  return context
}
