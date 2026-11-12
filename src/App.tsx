import * as React from "react"
import {
  BookOpenIcon,
  ChevronDownIcon,
  LayoutGridIcon,
  MoonIcon,
  PaletteIcon,
  SearchIcon,
  SunIcon,
} from "lucide-react"

import { Button } from "../registry/stylebase/ui/button"
import { Link, subtle } from "@/components/docs"
import { StyleMenu } from "@/components/style-switch"
import { useTheme } from "@/components/theme-provider"
import { navigate, usePathname } from "@/lib/router"
import { cn } from "@/lib/utils"
import { routes } from "@/routes"

const sections = [
  { group: "Docs", icon: BookOpenIcon },
  { group: "Design System", icon: PaletteIcon },
  { group: "Components", icon: LayoutGridIcon },
] as const

// Sidebar toggle: a window with a narrow left pane holding two items.
function SidebarIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.25}
      strokeLinecap="round"
      aria-hidden
    >
      <rect x="1.625" y="2.625" width="12.75" height="10.75" rx="2.75" />
      <path d="M6.125 2.625v10.75" />
      <path d="M3.875 5.375h0M3.875 7.375h0" strokeWidth={1.5} />
    </svg>
  )
}

const toggleClass =
  "text-muted hover:bg-transparent hover:text-ink [&_svg]:size-4"

function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 px-1 font-semibold">
      <svg viewBox="0 0 16 16" className="size-4" aria-hidden>
        <path
          fillRule="evenodd"
          fill="currentColor"
          d="M5 0h6a5 5 0 0 1 5 5v6a5 5 0 0 1-5 5H5a5 5 0 0 1-5-5V5a5 5 0 0 1 5-5Zm3 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z"
        />
      </svg>
      Stylebase
    </Link>
  )
}

function ThemeSwitch() {
  const { setTheme } = useTheme()
  const option =
    "flex size-6 items-center justify-center rounded-full text-muted transition-colors hover:text-ink [&_svg]:size-3.5"

  return (
    <div className="flex rounded-full bg-subtle p-0.5 shadow-[inset_0_0_0_0.5px_var(--sui-border)]">
      <button
        aria-label="Light theme"
        onClick={() => setTheme("light")}
        className={cn(
          option,
          "bg-surface text-ink shadow-card dark:bg-transparent dark:text-muted dark:shadow-none"
        )}
      >
        <SunIcon />
      </button>
      <button
        aria-label="Dark theme"
        onClick={() => setTheme("dark")}
        className={cn(option, "dark:bg-surface dark:text-ink dark:shadow-card")}
      >
        <MoonIcon />
      </button>
    </div>
  )
}

function Sidebar({
  pathname,
  onToggle,
  onNavigate,
  searchRef,
}: {
  pathname: string
  onToggle: () => void
  onNavigate: () => void
  searchRef: React.RefObject<HTMLInputElement | null>
}) {
  const [query, setQuery] = React.useState("")
  const [closed, setClosed] = React.useState<string[]>([])
  const matches = routes.filter((r) =>
    r.title.toLowerCase().includes(query.trim().toLowerCase())
  )

  return (
    <>
      <div className="flex h-8 items-center justify-between">
        <Logo />
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Close sidebar"
          className={toggleClass}
          onClick={onToggle}
        >
          <SidebarIcon />
        </Button>
      </div>
      <label className="flex h-8 items-center gap-2 rounded-lg bg-surface px-2.5 shadow-card">
        <SearchIcon className="size-3.5 shrink-0 text-muted" />
        <input
          ref={searchRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && matches[0]) {
              navigate(matches[0].path)
              setQuery("")
              onNavigate()
            }
            if (event.key === "Escape") setQuery("")
          }}
          placeholder="Search..."
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-placeholder"
        />
        <kbd className="flex gap-0.5 font-sans text-[11px] text-muted">
          <span className="rounded bg-subtle px-1">⌘</span>
          <span className="rounded bg-subtle px-1">K</span>
        </kbd>
      </label>
      <nav className="-mx-1 flex flex-col gap-3 overflow-y-auto px-1 pb-4">
        {sections.map(({ group, icon: Icon }) => {
          const items = matches.filter((r) => r.group === group)
          if (!items.length) return null
          const open = query !== "" || !closed.includes(group)
          const isComponents = group === "Components"

          return (
            <div key={group} className={cn(isComponents && "mt-3")}>
              {isComponents && (
                <div className="mb-3">
                  <StyleMenu />
                </div>
              )}
              <button
                onClick={() =>
                  setClosed(
                    open
                      ? [...closed, group]
                      : closed.filter((g) => g !== group)
                  )
                }
                aria-expanded={open}
                className={cn(
                  "flex h-7 w-full items-center gap-2 rounded-lg px-2 text-muted transition-colors hover:text-ink",
                  isComponents && "font-medium text-ink"
                )}
              >
                <Icon className="size-4 shrink-0 opacity-70" />
                {group}
                {isComponents && (
                  <span className="text-xs font-normal text-muted tabular-nums">
                    {items.length}
                  </span>
                )}
                <ChevronDownIcon
                  className={cn(
                    "size-3.5 opacity-60 transition-transform",
                    !open && "-rotate-90"
                  )}
                />
              </button>
              {open && (
                <div className="mt-0.5 flex flex-col gap-px">
                  {items.map((r) => (
                    <Link
                      key={r.path}
                      href={r.path}
                      onClick={onNavigate}
                      aria-current={r.path === pathname ? "page" : undefined}
                      className="flex h-7 items-center rounded-lg pr-2 pl-8 text-muted transition-colors hover:text-ink aria-[current=page]:bg-sidebar-accent aria-[current=page]:text-ink"
                    >
                      {r.title}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </nav>
    </>
  )
}

// Small filled caret for the previous and next links.
function Caret({ flip }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 14 14"
      className={cn("size-3.5", flip && "rotate-180")}
      aria-hidden
    >
      <path
        d="M9 3.6v6.8a.6.6 0 0 1-.97.47L4.4 7.47a.6.6 0 0 1 0-.94l3.63-3.4A.6.6 0 0 1 9 3.6Z"
        fill="currentColor"
      />
    </svg>
  )
}

// Previous and next page in sidebar order.
function PageLinks({ pathname }: { pathname: string }) {
  const index = routes.findIndex((r) => r.path === pathname)
  const previous = routes[index - 1]
  const next = routes[index + 1]
  const link = cn(
    "flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 transition-colors duration-150 hover:bg-sidebar-accent hover:text-ink",
    subtle
  )

  return (
    <nav className="mt-10 flex h-8 items-center justify-between gap-4">
      {previous ? (
        <Link href={previous.path} className={link}>
          <Caret />
          {previous.title}
        </Link>
      ) : (
        <span />
      )}
      {next && (
        <Link href={next.path} className={link}>
          {next.title}
          <Caret flip />
        </Link>
      )}
    </nav>
  )
}

export default function App() {
  const pathname = usePathname()
  const route = routes.find((r) => r.path === pathname)
  const Current = route?.page
  const [collapsed, setCollapsed] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const searchRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    document.title = route
      ? `${route.title} · Stylebase Design System`
      : "Stylebase Design System"
  }, [route])

  React.useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault()
        setCollapsed(false)
        setMobileOpen(true)
        requestAnimationFrame(() => searchRef.current?.focus())
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [])

  return (
    <div className="flex min-h-svh bg-sidebar text-[13px] leading-[1.4286] antialiased">
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/30 md:hidden"
          onClick={() => setMobileOpen(false)}
        />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 shrink-0 flex-col gap-3 bg-sidebar px-2.5 py-3 transition-transform md:sticky md:top-0 md:z-auto md:h-svh md:translate-x-0",
          mobileOpen ? "translate-x-0" : "-translate-x-full",
          collapsed && "md:hidden"
        )}
      >
        <Sidebar
          pathname={pathname}
          searchRef={searchRef}
          onNavigate={() => setMobileOpen(false)}
          onToggle={() => {
            setMobileOpen(false)
            setCollapsed(true)
          }}
        />
      </aside>
      <div
        className={cn(
          "flex min-w-0 flex-1 flex-col md:py-2 md:pr-2",
          collapsed && "md:pl-2"
        )}
      >
        <main className="flex-1 bg-background md:rounded-[18px] md:border md:border-black/[0.035] md:shadow-[0_1px_0_rgba(0,0,0,0.04),0_2px_1px_-1px_rgba(0,0,0,0.05)] dark:md:border-white/[0.09] dark:md:shadow-[0_1px_0_rgba(0,0,0,0.45),0_2px_1px_-1px_rgba(0,0,0,0.5)]">
          <header className="flex h-14 items-center justify-between gap-3 px-4 md:h-11 md:px-7 md:pt-4">
            <div className="flex items-center gap-2">
              <Button
                size="icon-sm"
                variant="ghost"
                aria-label="Open sidebar"
                className={cn(toggleClass, !collapsed && "md:hidden")}
                onClick={() => {
                  setCollapsed(false)
                  setMobileOpen(true)
                }}
              >
                <SidebarIcon />
              </Button>
              <span className="md:hidden">
                <Logo />
              </span>
            </div>
            <ThemeSwitch />
          </header>
          <div
            className={cn(
              "mx-auto px-6 pt-4 pb-16 md:box-content md:px-12 md:pt-9",
              route?.group === "Components" ? "max-w-[894px]" : "max-w-[720px]"
            )}
          >
            {Current ? (
              <>
                {route.group !== "Design System" && !route.ported && (
                  <nav
                    aria-label="Breadcrumb"
                    className={cn(
                      "mb-3.5 flex h-6 items-center gap-1.5",
                      subtle
                    )}
                  >
                    <span className="-ml-[5px] px-[5px] py-0.5">
                      {route.group}
                    </span>
                    <Caret flip />
                    <span className="text-ink">{route.title}</span>
                  </nav>
                )}
                <Current />
                {!route.ported && <PageLinks pathname={pathname} />}
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <h1 className="text-xl font-semibold">Page not found</h1>
                <Link href="/" className="text-muted underline">
                  Back to the introduction
                </Link>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}
