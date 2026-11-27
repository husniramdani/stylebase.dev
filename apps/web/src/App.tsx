import * as React from "react"
import { SearchIcon } from "lucide-react"

import {
  BlocksIcon,
  ComponentsIcon,
  DesignSystemIcon,
  DocsIcon,
  IllustrationsIcon,
  MotionIcon,
  SidebarChevronIcon,
} from "@/components/doc-icons"
import {
  IconButton,
  Link,
  Logo,
  SoundSwitch,
  subtle,
  ThemeSwitch,
} from "@/components/docs"
import { navigate, usePathname } from "@/lib/router"
import { cn } from "@/lib/utils"
import HomePage from "@/pages/home"
import { platform, platformLabel, platforms, platformUrl } from "@/platform"
import { routes, routesFor } from "@/routes"

const sections = [
  { group: "Docs", icon: DocsIcon },
  { group: "Design System", icon: DesignSystemIcon },
  { group: "Components", icon: ComponentsIcon },
  { group: "Blocks", icon: BlocksIcon },
  { group: "Illustrations", icon: IllustrationsIcon },
  { group: "Motion", icon: MotionIcon },
] as const

// The search shortcut's modifier: ⌘ on Apple keyboards, Ctrl elsewhere.
const modKey = /Mac|iP(hone|ad|od)/.test(navigator.platform) ? "⌘" : "Ctrl"

// Item groups: counted in the sidebar and drawn with the wide item page.
const itemGroups: string[] = ["Components", "Blocks", "Illustrations", "Motion"]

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

// Web · iOS · Android: each is its own site. The link keeps the page when the other site has it, else opens its first
// page.
function PlatformSwitch({ pathname }: { pathname: string }) {
  return (
    <nav className="docs-platforms" aria-label="Platform">
      {platforms.map(({ id, label }) => {
        const pages = routesFor(id)
        const path = pages.some((r) => r.path === pathname)
          ? pathname
          : pages[0].path
        return (
          <a
            key={id}
            href={platformUrl(id, path)}
            aria-current={id === platform ? "page" : undefined}
          >
            {label}
          </a>
        )
      })}
    </nav>
  )
}

const toggleClass =
  "text-muted hover:bg-transparent hover:text-main [&_svg]:size-4"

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
  // On an item page only its own section starts open.
  const [closed, setClosed] = React.useState<string[]>(() => {
    const group = routes.find((r) => r.path === pathname)?.group
    return group && itemGroups.includes(group)
      ? sections.map((s) => s.group).filter((g) => g !== group)
      : []
  })
  const search = query.trim().toLowerCase()
  // Titles match anywhere; categories at a word start, so "ai" skips "Pain points".
  const matches = routes.filter(
    (r) =>
      r.title.toLowerCase().includes(search) ||
      (r.category && ` ${r.category.toLowerCase()}`.includes(` ${search}`))
  )

  return (
    <>
      <div className="docs-sidebar__head">
        <Logo />
        <IconButton
          aria-label="Close sidebar"
          className={cn(toggleClass, "docs-sidebar__collapse")}
          onClick={onToggle}
        >
          <SidebarIcon />
        </IconButton>
      </div>
      <PlatformSwitch pathname={pathname} />
      <label className="docs-sidebar__search">
        <SearchIcon className="size-3.5 shrink-0 text-muted" />
        <input
          ref={searchRef}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            // Enter opens the first title match before any category match.
            const first =
              matches.find((r) => r.title.toLowerCase().includes(search)) ??
              matches[0]
            if (event.key === "Enter" && first) {
              navigate(first.path)
              setQuery("")
              onNavigate()
            }
            if (event.key === "Escape") setQuery("")
          }}
          placeholder="Search..."
          className="min-w-0 flex-1 bg-transparent outline-none placeholder:text-placeholder"
        />
        <kbd className="flex gap-0.5 font-sans text-[11px] text-muted">
          <span className="rounded bg-subtle px-1">{modKey}</span>
          <span className="rounded bg-subtle px-1">K</span>
        </kbd>
      </label>
      <nav className="docs-sidebar__nav">
        {sections.map(({ group, icon: Icon }) => {
          const items = matches.filter((r) => r.group === group)
          if (!items.length) return null
          const open = query !== "" || !closed.includes(group)
          const isComponents = itemGroups.includes(group)

          return (
            <div
              key={group}
              className={cn(isComponents && "docs-sidebar__components")}
            >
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
                  "docs-sidebar__group",
                  isComponents && "docs-sidebar__group--components"
                )}
              >
                <Icon />
                {group}
                {isComponents && (
                  <span className="docs-sidebar__count">
                    {items.filter((r) => r.title !== "Overview").length}
                  </span>
                )}
                <span
                  className="docs-sidebar__chevron"
                  data-open={open || undefined}
                >
                  <SidebarChevronIcon />
                </span>
              </button>
              {open && (
                <div className="docs-sidebar__items">
                  {items.map((r, index) => (
                    <React.Fragment key={r.path}>
                      {r.category &&
                        r.category !== items[index - 1]?.category && (
                          <div className="docs-sidebar__category">
                            {r.category}
                          </div>
                        )}
                      <Link
                        href={r.path}
                        onClick={onNavigate}
                        aria-current={r.path === pathname ? "page" : undefined}
                        className="docs-sidebar__link"
                      >
                        {r.title}
                      </Link>
                    </React.Fragment>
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
    "flex h-8 items-center gap-1.5 rounded-[8px] px-2.5 transition-colors duration-150 hover:bg-sidebar-accent hover:text-main",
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

function DocsApp({ pathname }: { pathname: string }) {
  const route = routes.find((r) => r.path === pathname)
  const Current = route?.page
  const [collapsed, setCollapsed] = React.useState(false)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const searchRef = React.useRef<HTMLInputElement>(null)

  React.useEffect(() => {
    const site = platformLabel
      ? `Stylebase for ${platformLabel}`
      : "Stylebase Design System"
    document.title = route
      ? `${route.title === "Overview" ? `${route.group} overview` : route.title} · ${site}`
      : site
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
    <div className="docs-shell" data-collapsed={collapsed || undefined}>
      {mobileOpen && (
        <div className="docs-scrim" onClick={() => setMobileOpen(false)} />
      )}
      <aside className="docs-sidebar" data-open={mobileOpen || undefined}>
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
      <div className="docs-main-col">
        <div
          className="docs-frame-edge docs-frame-edge--top"
          aria-hidden="true"
        />
        <main className="docs-panel">
          <header className="docs-topbar">
            <IconButton
              aria-label="Open sidebar"
              className={cn(
                toggleClass,
                "docs-topbar__menu",
                !collapsed && "docs-topbar__menu--mobile"
              )}
              onClick={() => {
                setCollapsed(false)
                setMobileOpen(true)
              }}
            >
              <span className="docs-topbar__icon-desktop">
                <SidebarIcon />
              </span>
              <svg
                className="docs-topbar__icon-mobile"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden
              >
                <path d="M3 5a1 1 0 0 1 1-1h16a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1Zm0 7a1 1 0 0 1 1-1h16a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1Zm0 7a1 1 0 0 1 1-1h16a1 1 0 1 1 0 2H4a1 1 0 0 1-1-1Z" />
              </svg>
            </IconButton>
            <span className="docs-topbar__logo">Stylebase</span>
            <div className="docs-topbar__theme flex items-center gap-2">
              <SoundSwitch />
              <ThemeSwitch />
            </div>
          </header>
          <div
            className={cn(
              "docs-content",
              route && itemGroups.includes(route.group)
                ? "max-w-[894px]"
                : "max-w-[720px]"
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
                    {route.category && (
                      <>
                        <span>{route.category}</span>
                        <Caret flip />
                      </>
                    )}
                    <span className="text-main">{route.title}</span>
                  </nav>
                )}
                <Current />
                {!route.ported && <PageLinks pathname={pathname} />}
              </>
            ) : (
              <div className="flex flex-col gap-2">
                <h1 className="text-xl font-semibold">Page not found</h1>
                <Link href="/docs" className="text-muted underline">
                  Back to the introduction
                </Link>
              </div>
            )}
            <footer className="doc__footer">
              <span>Stylebase · Free component library</span>
              <span>
                Made by{" "}
                <a
                  href="https://github.com/husniramdani"
                  className="doc__footer-link"
                >
                  husniramdani
                </a>
              </span>
            </footer>
          </div>
        </main>
        <div
          className="docs-frame-edge docs-frame-edge--bottom"
          aria-hidden="true"
        />
      </div>
    </div>
  )
}

// Docs pages used to live at the root (/components/button); send old links to /docs. The iOS and Android sites have
// no home page, so they open on the Introduction.
function legacyPath(pathname: string) {
  if (platform !== "web") return pathname === "/" ? "/docs" : undefined
  if (pathname === "/surfaces") return "/docs/radius"
  const moved = `/docs${pathname.replace(/\/$/, "")}`
  return routes.some((r) => r.path === moved) ? moved : undefined
}

export default function App() {
  const pathname = usePathname()
  const legacy =
    platform === "web" && (pathname === "/" || pathname.startsWith("/docs"))
      ? undefined
      : legacyPath(pathname)

  React.useLayoutEffect(() => {
    if (!legacy) return
    window.history.replaceState(
      null,
      "",
      legacy + window.location.search + window.location.hash
    )
    window.dispatchEvent(new PopStateEvent("popstate"))
  }, [legacy])

  if (legacy) return null
  if (pathname === "/") return <HomePage />
  return <DocsApp pathname={pathname} />
}
