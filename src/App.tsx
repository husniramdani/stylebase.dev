import { useEffect } from "react"
import { MoonIcon, SunIcon } from "lucide-react"

import { Button } from "../registry/spindyzel/ui/button"
import { Link } from "@/components/docs"
import { useTheme } from "@/components/theme-provider"
import { usePathname } from "@/lib/router"
import { cn } from "@/lib/utils"
import { routes } from "@/routes"

const groups = ["Getting started", "Foundations", "Components"] as const

function ThemeToggle() {
  const { setTheme } = useTheme()
  return (
    <Button
      size="icon-sm"
      variant="ghost"
      aria-label="Toggle dark mode"
      onClick={() =>
        setTheme(
          document.documentElement.classList.contains("dark") ? "light" : "dark"
        )
      }
    >
      <SunIcon className="hidden dark:block" />
      <MoonIcon className="dark:hidden" />
    </Button>
  )
}

export default function App() {
  const pathname = usePathname()
  const route = routes.find((r) => r.path === pathname)
  const Current = route?.page

  useEffect(() => {
    document.title = route
      ? `${route.title} · Spindyzel Design System`
      : "Spindyzel Design System"
  }, [route])

  return (
    <div className="mx-auto flex min-h-svh max-w-6xl flex-col text-[13px] md:flex-row">
      <aside className="flex shrink-0 flex-col gap-4 border-b px-6 pt-5 pb-3 md:sticky md:top-0 md:h-svh md:w-60 md:gap-6 md:overflow-y-auto md:border-r md:border-b-0 md:py-10 md:pb-6">
        <div className="flex items-center justify-between">
          <Link href="/" className="font-semibold">
            Spindyzel
          </Link>
          <ThemeToggle />
        </div>
        <nav className="-mx-6 flex [scrollbar-width:none] gap-0.5 overflow-x-auto px-6 md:mx-0 md:flex-col md:gap-5 md:overflow-visible md:px-0">
          {groups.map((group) => (
            <div key={group} className="flex shrink-0 gap-0.5 md:flex-col">
              <span className="hidden px-2 pb-1 text-xs text-muted-foreground md:block">
                {group}
              </span>
              {routes
                .filter((r) => r.group === group)
                .map((r) => (
                  <Link
                    key={r.path}
                    href={r.path}
                    aria-current={r.path === pathname ? "page" : undefined}
                    className={cn(
                      "shrink-0 rounded-md px-2 py-1 whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                      "aria-[current=page]:bg-muted aria-[current=page]:font-medium aria-[current=page]:text-foreground"
                    )}
                  >
                    {r.title}
                  </Link>
                ))}
            </div>
          ))}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 px-6 py-10 md:px-12">
        <div className="mx-auto max-w-3xl">
          {Current ? (
            <Current />
          ) : (
            <div className="flex flex-col gap-2">
              <h1 className="text-xl font-semibold">Page not found</h1>
              <Link href="/" className="text-muted-foreground underline">
                Back to the introduction
              </Link>
            </div>
          )}
        </div>
      </main>
    </div>
  )
}
