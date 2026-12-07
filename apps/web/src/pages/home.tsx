import * as React from "react"
import {
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  MenuIcon,
  MoonIcon,
  PlayIcon,
  SunIcon,
  Volume2Icon,
  XIcon,
} from "lucide-react"

import { changelog } from "@/changelog"
import { demoFor } from "@/components/component-page"
import {
  Link,
  Logo,
  SoundSwitch,
  ThemeSwitch,
  useSounds,
} from "@/components/docs"
import { useTheme } from "@/components/theme-provider"
import { navigate } from "@/lib/router"
import { cn } from "@/lib/utils"
import { routes } from "@/routes"
import { AgentTeam } from "../../registry/stylebase/ui/agent-team"
import { Badge } from "../../registry/stylebase/ui/badge"
import { Button } from "../../registry/stylebase/ui/button"
import { Checkbox } from "../../registry/stylebase/ui/checkbox"
import { ChangeSummary } from "../../registry/stylebase/ui/change-summary"
import { DropdownMenu } from "../../registry/stylebase/ui/dropdown-menu"
import { DecisionInbox } from "../../registry/stylebase/ui/decision-inbox"
import { GlowCloud } from "../../registry/stylebase/ui/glow-cloud"
import { GridBackground } from "../../registry/stylebase/ui/grid-background"
import { IconButton } from "../../registry/stylebase/ui/icon-button"
import { MessageActions } from "../../registry/stylebase/ui/message-actions"
import { NumberTicker } from "../../registry/stylebase/ui/number-ticker"
import { SegmentedControl } from "../../registry/stylebase/ui/segmented-control"
import { Select } from "../../registry/stylebase/ui/select"
import {
  ShimmerText,
  Skeleton as ShimmerBlock,
} from "../../registry/stylebase/ui/shimmer-loader"
import { Switch } from "../../registry/stylebase/ui/switch"
import { TagInput } from "../../registry/stylebase/ui/tag-input"
import { TextField } from "../../registry/stylebase/ui/text-field"
import { TextReveal } from "../../registry/stylebase/ui/text-reveal"
import { ThinkingLoader } from "../../registry/stylebase/ui/thinking-loader"
import { ToolCallCard } from "../../registry/stylebase/ui/tool-call-card"

// Item counts come from the docs routes, so the page never goes stale.
const count = (group: string) =>
  routes.filter((r) => r.group === group && r.title !== "Overview").length

const slug = (name: string) => name.toLowerCase().replace(/ /g, "-")

// Sets data-shown once the element scrolls into view; CSS plays the entrance.
function useReveal<T extends HTMLElement>() {
  const ref = React.useRef<T>(null)
  React.useEffect(() => {
    const node = ref.current
    if (!node) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        node.dataset.shown = ""
        observer.disconnect()
      },
      { threshold: 0.15 }
    )
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return ref
}

// Four corner dots, like a selected layer in a design tool.
function Handles() {
  return (
    <span className="home-handles" aria-hidden>
      <i />
      <i />
      <i />
      <i />
    </span>
  )
}

// Says one thing to a mouse and another to a finger; CSS shows one by (hover: none).
function Say({ hover, touch }: { hover: string; touch: string }) {
  return (
    <>
      <span className="home-on-hover">{hover}</span>
      <span className="home-on-touch">{touch}</span>
    </>
  )
}

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = React.useState(false)
  return (
    <button
      type="button"
      aria-label="Copy command"
      className="doc-icon-btn"
      onClick={() => {
        navigator.clipboard.writeText(text)
        setCopied(true)
        setTimeout(() => setCopied(false), 1500)
      }}
    >
      {copied ? (
        <CheckIcon className="size-3.5" />
      ) : (
        <CopyIcon className="size-3.5" />
      )}
    </button>
  )
}

/* ---------- Header ---------- */

const nav = [
  ["/docs", "Docs", "Install, theming and every item"],
  ["/docs/components", "Components", `${count("Components")} interface parts`],
  [
    "/docs/illustrations",
    "Illustrations",
    `${count("Illustrations")} animated scenes`,
  ],
  ["/docs/using-with-ai", "For agents", "MCP server and agent rules"],
] as const

// Below md the links and theme switch move into Stylebase's own Dropdown Menu.
function PhoneMenu() {
  const { theme, setTheme } = useTheme()
  const [sounds, toggleSounds] = useSounds()
  return (
    <DropdownMenu
      align="end"
      width={248}
      aria-label="Site menu"
      items={[
        ...nav.map(([href, label, description]) => ({
          label,
          description,
          onSelect: () => navigate(href),
        })),
        {
          label: "Dark",
          icon: <MoonIcon />,
          checked: theme === "dark",
          divider: true,
          onSelect: () => setTheme("dark"),
        },
        {
          label: "Light",
          icon: <SunIcon />,
          checked: theme === "light",
          onSelect: () => setTheme("light"),
        },
        {
          label: "Sounds",
          icon: <Volume2Icon />,
          type: "checkbox",
          checked: sounds,
          divider: true,
          keepOpen: true,
          onSelect: toggleSounds,
        },
      ]}
      trigger={({ open, triggerProps }) => (
        <IconButton
          {...triggerProps}
          variant="secondary"
          label="Menu"
          icon={open ? <XIcon /> : <MenuIcon />}
        />
      )}
    />
  )
}

function Header() {
  return (
    <>
      {/* The newest changelog entry, so the bar updates with each release. */}
      <Link href="/docs/changelog" className="home-announce">
        <span className="home-announce__tag">New</span>
        <span className="home-announce__text">{changelog[0].title} ↗</span>
      </Link>
      <header className="home-header">
        <div className="home-header__bar">
          <Logo />
          <nav className="hidden items-center gap-0.5 md:flex">
            {nav.map(([href, label]) => (
              <Link key={href} href={href} className="home-nav-link">
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2 md:gap-3">
            <span className="hidden md:contents">
              <SoundSwitch />
              <ThemeSwitch />
            </span>
            <Button size="sm" onClick={() => navigate("/docs/installation")}>
              Get started
            </Button>
            <span className="contents md:hidden">
              <PhoneMenu />
            </span>
          </div>
        </div>
      </header>
    </>
  )
}

/* ---------- Hero ---------- */

const managers = {
  pnpm: "pnpm dlx",
  npm: "npx",
  yarn: "yarn dlx",
  bun: "bunx --bun",
} as const
type Manager = keyof typeof managers

// The setup prompt a reader pastes into their coding agent: the Installation page's steps for each target.
// iOS and Android install through Swift Package Manager and Gradle, so the package manager only changes the web ones.
const stackIcon = (id: string) => (
  <svg viewBox="0 0 24 24">
    <use href={`/stack-icons.svg#${id}`} />
  </svg>
)

const targets = (
  [
    { value: "react", label: "React", description: "Tailwind CSS v4" },
    { value: "vue", label: "Vue", description: "Tailwind CSS v4" },
    { value: "svelte", label: "Svelte", description: "Tailwind CSS v4" },
    { value: "ios", label: "iOS", description: "SwiftUI" },
    { value: "android", label: "Android", description: "Jetpack Compose" },
  ] as const
).map((target) => ({ ...target, icon: stackIcon(target.value) }))
type Target = (typeof targets)[number]["value"]

function setupPrompt(target: Target, manager: Manager) {
  const run = managers[manager]
  const check = "Then render the button on a screen to check that it works."
  switch (target) {
    case "react":
      return `Set up Stylebase in this React project with ${manager}. It needs Tailwind CSS v4 and an @/ import alias. Run these from the project root:

1. Add the style, which creates components.json and writes the tokens into the CSS:
   ${run} shadcn@latest init https://stylebase.dev/r/style.json
2. Add the registry:
   ${run} shadcn@latest registry add @stylebase=https://stylebase.dev/r/{name}.json
3. Add the agent skill, which teaches you how to build with Stylebase:
   ${run} shadcn@latest add @stylebase/skill
4. Add a first component:
   ${run} shadcn@latest add @stylebase/button

${check} Components land in components/ui/. If a step fails, follow https://stylebase.dev/docs/installation`
    case "vue":
      return `Set up Stylebase in this Vue 3.5 project with ${manager}. It needs Tailwind CSS v4 and an @/ import alias. Run these from the project root:

1. Add the registry to components.json (run ${run} shadcn-vue@latest init first if there is none):
   "registries": { "@stylebase": "https://stylebase.dev/r/vue/{name}.json" }
2. Add the style, which writes the tokens into the CSS:
   ${run} shadcn-vue@latest add @stylebase/style
3. Add the agent skill, which teaches you how to build with Stylebase:
   ${run} shadcn-vue@latest add @stylebase/skill
4. Add a first component:
   ${run} shadcn-vue@latest add @stylebase/button

${check} Components land in components/ui/. If a step fails, follow https://stylebase.dev/docs/installation?framework=vue`
    case "svelte":
      return `Set up Stylebase in this Svelte 5 project with ${manager}. It needs Tailwind CSS v4. Run these from the project root:

1. Set up shadcn-svelte, keeping its default aliases:
   ${run} shadcn-svelte@latest init
2. Add the style, which writes the tokens into the CSS:
   ${run} shadcn-svelte@latest add https://stylebase.dev/r/svelte/style.json
3. Add the agent skill, which teaches you how to build with Stylebase:
   ${run} shadcn-svelte@latest add https://stylebase.dev/r/svelte/skill.json
4. Add a first component:
   ${run} shadcn-svelte@latest add https://stylebase.dev/r/svelte/button.json

${check} Components land in src/lib/components/ui/. If a step fails, follow https://stylebase.dev/docs/installation?framework=svelte`
    case "ios":
      return `Set up Stylebase in this iOS app with Swift Package Manager. It is a SwiftUI-only Swift package with Inter included, for Xcode 16+ and iOS 17+.

1. Add the package, Up to Next Major Version from 0.1.0:
   .package(url: "https://github.com/husniramdani/stylebase.dev", from: "0.1.0")
2. Link its product to the app target:
   .product(name: "Stylebase", package: "stylebase.dev")
   In an Xcode project, add the package to the project and tick Stylebase for the app target.
3. Use a first component:
   import Stylebase
   Button("Save") { }.buttonStyle(.stylebase(.primary))

Build the app to check that it works. If a step fails, follow https://ios.stylebase.dev/docs/installation`
    case "android":
      return `Set up Stylebase in this Android app with Gradle. It is one Jetpack Compose library on Maven Central with Inter included, for minSdk 24+.

1. Make sure settings.gradle.kts lists mavenCentral() under dependencyResolutionManagement repositories.
2. Add the library to the app module's build.gradle.kts:
   implementation("dev.stylebase:stylebase:0.1.0")
3. Wrap the screens in StylebaseTheme once and use a first component:
   import dev.stylebase.Button
   import dev.stylebase.StylebaseTheme
   StylebaseTheme { Button(onClick = { }, label = "Save") }

Build the app to check that it works. If a step fails, follow https://android.stylebase.dev/docs/installation`
  }
}

function Hero() {
  const [target, setTarget] = React.useState<Target>("react")
  const [manager, setManager] = React.useState<Manager>("pnpm")
  const native = target === "ios" || target === "android"
  const prompt = setupPrompt(target, manager)
  const [copied, setCopied] = React.useState(false)

  return (
    <section className="home-hero">
      <GridBackground
        size={48}
        fade={80}
        speed={4}
        color="var(--doc-border)"
        className="home-hero__grid"
      />
      <div className="home-hero__dots" aria-hidden />
      <div className="home-hero__inner">
        <h1 className="home-h1">
          <span className="home-in" style={{ "--i": 0 } as React.CSSProperties}>
            Calm components
          </span>
          <span
            className="home-in home-pixel"
            style={{ "--i": 1 } as React.CSSProperties}
          >
            you own.
          </span>
        </h1>
        <div
          className="home-in home-install"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          <div className="home-setup">
            {/* One line of the prompt is enough to see what it is; the button copies all of it */}
            <p className="home-setup__line">
              <span className="doc-command__prompt" aria-hidden>
                {"> "}
              </span>
              {prompt.slice(0, prompt.indexOf("\n"))}
            </p>
            <div className="home-setup__bar">
              <Select
                aria-label="Framework"
                className="home-setup__select"
                value={target}
                onChange={(value) => setTarget(value as Target)}
                options={targets}
              />
              {!native && (
                <Select
                  aria-label="Package manager"
                  className="home-setup__select"
                  value={manager}
                  onChange={(value) => setManager(value as Manager)}
                  options={Object.keys(managers).map((value) => ({
                    value,
                    label: value,
                    icon: stackIcon(value),
                  }))}
                />
              )}
              <Button
                size="lg"
                className="home-setup__copy"
                data-copied={copied || undefined}
                icon={copied ? <CheckIcon /> : <CopyIcon />}
                onClick={() => {
                  navigator.clipboard.writeText(prompt)
                  setCopied(true)
                  setTimeout(() => setCopied(false), 1500)
                }}
              >
                {copied ? "Copied" : "Copy prompt"}
              </Button>
            </div>
          </div>
          <p className="home-note">
            Copies every setup step · paste into Claude Code, Cursor or Codex
          </p>
        </div>
        <div
          className="home-in flex flex-wrap justify-center gap-3"
          style={{ "--i": 3 } as React.CSSProperties}
        >
          <Button
            size="lg"
            variant="secondary"
            iconRight={<ArrowRightIcon />}
            onClick={() => navigate("/docs/installation")}
          >
            Read the docs
          </Button>
          <Button
            size="lg"
            variant="secondary"
            onClick={() => navigate("/docs/components")}
          >
            Browse components
          </Button>
        </div>
      </div>
      <div className="home-strip">
        <span className="home-eyebrow">Built on</span>
        <ul>
          {[
            "Plain CSS tokens",
            "Tailwind CSS v4",
            "shadcn CLI",
            "MCP ready",
            "Any coding agent",
          ].map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ---------- Product: scenes built only from components ---------- */

// Wraps one component in a scene; while inspected it gets a frame, handles and its name.
// A mouse inspects what it points at. A finger has no hover, so after a touch the frame
// stays on the last part touched or used until another part is touched.
const InspectContext = React.createContext<{
  active: string | null
  setActive: (name: string | null) => void
  release: () => void
}>({ active: null, setActive: () => {}, release: () => {} })

function Part({
  name,
  className,
  children,
}: {
  name: string
  className?: string
  children: React.ReactNode
}) {
  const { active, setActive, release } = React.useContext(InspectContext)
  const ref = React.useRef<HTMLDivElement>(null)
  const framed = active === name
  // While framed, the frame also wraps whatever the part has open outside its box, such as a
  // menu in the top layer or a tooltip, and shrinks back when it closes.
  const [reach, setReach] = React.useState<string>()
  React.useEffect(() => {
    const part = ref.current
    if (!framed || !part) return setReach(undefined)
    let raf = 0
    const measure = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const box = part.getBoundingClientRect()
        let { top, right, bottom, left } = box
        for (const el of part.querySelectorAll<HTMLElement>(
          ":scope > :not(.home-part__frame), :scope > :not(.home-part__frame) *"
        )) {
          if (!/^(absolute|fixed)$/.test(getComputedStyle(el).position))
            continue
          // Measured where its open or close animation ends, so the frame moves with a popup
          // from its first frame instead of following it; the animations seek back untouched.
          const moving = el.getAnimations().filter((a) => {
            const { delay = 0, endTime } = {
              ...a.effect?.getTiming(),
              ...a.effect?.getComputedTiming(),
            }
            return (
              a.playState === "running" &&
              Number.isFinite(endTime) &&
              Number(a.currentTime) >= delay
            )
          })
          const now = moving.map((a) => a.currentTime)
          moving.forEach(
            (a) =>
              (a.currentTime =
                Number(a.effect!.getComputedTiming().endTime) - 0.01)
          )
          const shown = el.checkVisibility({
            opacityProperty: true,
            visibilityProperty: true,
          })
          const r = el.getBoundingClientRect()
          moving.forEach((a, i) => (a.currentTime = now[i]))
          if (!shown) continue
          // Skips screen-reader-only text, a 1px box that may sit just outside the part
          if (r.width <= 1 || r.height <= 1) continue
          top = Math.min(top, r.top)
          right = Math.max(right, r.right)
          bottom = Math.max(bottom, r.bottom)
          left = Math.min(left, r.left)
        }
        const grow = [
          box.top - top,
          right - box.right,
          bottom - box.bottom,
          box.left - left,
        ]
        setReach(
          grow.some((d) => d >= 1)
            ? grow.map((d) => `${-6 - Math.round(d)}px`).join(" ")
            : undefined
        )
      })
    }
    measure()
    const events = [
      "toggle",
      "transitionstart",
      "transitionend",
      "animationstart",
      "animationend",
    ]
    events.forEach((type) => part.addEventListener(type, measure, true))
    window.addEventListener("scroll", measure, { capture: true, passive: true })
    window.addEventListener("resize", measure)
    const resized = new ResizeObserver(measure)
    resized.observe(part)
    const changed = new MutationObserver(measure)
    changed.observe(part, { subtree: true, childList: true, attributes: true })
    return () => {
      cancelAnimationFrame(raf)
      events.forEach((type) => part.removeEventListener(type, measure, true))
      window.removeEventListener("scroll", measure, true)
      window.removeEventListener("resize", measure)
      resized.disconnect()
      changed.disconnect()
    }
  }, [framed])

  return (
    <div
      ref={ref}
      className={cn("home-part", className)}
      data-active={framed || undefined}
      onPointerEnter={(e) => e.pointerType === "mouse" && setActive(name)}
      onPointerLeave={release}
      // A finger frames a part when the touch ends, so a scroll that starts on it doesn't.
      // Capture, so a component that stops its own pointer events still gets framed.
      onPointerUpCapture={(e) => e.pointerType !== "mouse" && setActive(name)}
      // Focus frames it too: tabbing, or the arrows above a phone keyboard.
      onFocusCapture={() => setActive(name)}
      onBlurCapture={release}
    >
      {children}
      <span className="home-part__frame" style={{ inset: reach }} aria-hidden>
        <span className="home-part__tag">{name}</span>
        <Handles />
      </span>
    </div>
  )
}

function AgentScene() {
  // 0 thinking · 1 tool running · 2 tool done · 3 answer
  const [step, setStep] = React.useState(0)
  const [run, setRun] = React.useState(0)
  React.useEffect(() => {
    const timers = [1400, 2900, 3500].map((at, index) =>
      window.setTimeout(() => setStep(index + 1), at)
    )
    return () => timers.forEach(clearTimeout)
  }, [run])

  return (
    <div className="flex w-full flex-col gap-4 text-left">
      <div className="self-end rounded-2xl bg-[var(--doc-muted-bg)] px-3.5 py-2">
        Which deals should I chase this week?
      </div>
      <Part name="Thinking Loader" className="self-start">
        <ThinkingLoader
          key={run}
          phases={["Reading your pipeline", "Checking activity"]}
          interval={700}
          done={step >= 1}
          doneLabel={(s) => `Thought for ${Math.max(1, s)}s`}
        />
      </Part>
      {step >= 1 && (
        <Part name="Tool Call Card" className="home-pop">
          <ToolCallCard
            name="crm.list_deals"
            status={step >= 2 ? "success" : "running"}
            summary={
              step >= 2
                ? "Found 3 deals with no reply in 7 days"
                : "Looking up open deals"
            }
            args={{ stage: "negotiation", idle_days: 7 }}
            result={
              step >= 2
                ? { deals: ["Northwind", "Globex", "Initech"], total: 3 }
                : undefined
            }
          />
        </Part>
      )}
      {step >= 3 && (
        <div className="home-pop flex flex-col gap-2">
          <p className="leading-6">
            Start with <strong className="font-medium">Northwind</strong>: $48k,
            and their trial ends Friday. Globex and Initech went quiet after the
            pricing call, so a short check-in should do.
          </p>
          <div className="flex items-center justify-between gap-2">
            <Part name="Message Actions" className="min-w-0 flex-1">
              <MessageActions versions={1} />
            </Part>
            <Part name="Button" className="shrink-0">
              <Button
                size="sm"
                variant="ghost"
                icon={<PlayIcon />}
                onClick={() => {
                  setStep(0)
                  setRun(run + 1)
                }}
              >
                Replay
              </Button>
            </Part>
          </div>
        </div>
      )}
    </div>
  )
}

function FormScene() {
  const [role, setRole] = React.useState<string | null>("design")
  const [digest, setDigest] = React.useState(true)
  return (
    <div className="grid w-full gap-4 text-left sm:grid-cols-2">
      <Part name="Text Field">
        <TextField label="Workspace name" defaultValue="Acme" clearable />
      </Part>
      <Part name="Select">
        <Select
          label="Your role"
          value={role}
          onChange={setRole}
          options={[
            {
              value: "design",
              label: "Design",
              description: "Screens and flows",
            },
            {
              value: "eng",
              label: "Engineering",
              description: "Code and reviews",
            },
            { value: "pm", label: "Product", description: "Plans and specs" },
          ]}
        />
      </Part>
      <Part name="Tag Input" className="sm:col-span-2">
        <TagInput
          label="Invite teammates"
          placeholder="Paste emails…"
          defaultValue={["ana@acme.co", "li@acme.co"]}
          avatar
        />
      </Part>
      <Part name="Switch" className="justify-self-start sm:col-span-2">
        <Switch
          checked={digest}
          onChange={(event) => setDigest(event.target.checked)}
          label="Weekly digest"
          description={digest ? "Every Monday at 9:00" : "Off"}
        />
      </Part>
      <Part name="Button" className="flex gap-2 justify-self-end sm:col-span-2">
        <Button variant="ghost">Skip</Button>
        <Button iconRight={<ArrowRightIcon />}>Continue</Button>
      </Part>
    </div>
  )
}

function InboxScene() {
  return (
    <div className="grid w-full items-start gap-4 text-left sm:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
      <Part name="Decision Inbox">
        <DecisionInbox
          decisions={[
            {
              id: "refund",
              title: "Refund Globex's last invoice?",
              detail: "$1,200 · billed twice in October",
              primary: "Refund",
              secondary: "Ask why",
            },
            {
              id: "seats",
              title: "Add 5 seats for Initech?",
              detail: "Their admin asked on Tuesday",
              primary: "Add seats",
              secondary: "Later",
            },
            {
              id: "launch",
              title: "Publish the launch post?",
              detail: "Reviewed by 2 people",
              primary: "Publish",
              secondary: "Hold",
            },
          ]}
        />
      </Part>
      <Part name="Change Summary">
        <ChangeSummary
          period="Since Monday"
          changes={[
            {
              label: "Revenue",
              change: "+12.4%",
              tone: "good",
              direction: "up",
            },
            {
              label: "Churn",
              change: "−0.8%",
              tone: "good",
              direction: "down",
            },
            {
              label: "Response time",
              change: "+3 min",
              tone: "bad",
              direction: "up",
            },
          ]}
        />
      </Part>
    </div>
  )
}

const scenes = {
  agent: {
    tab: "Assistant",
    title: "An AI chat that feels finished",
    text: "Thinking states, tool calls and message actions, designed to sit together.",
    parts: ["Thinking Loader", "Tool Call Card", "Message Actions", "Button"],
    Scene: AgentScene,
  },
  form: {
    tab: "Onboarding",
    title: "Forms people get through",
    text: "Labels, hints, chips and toggles with one look and one keyboard model.",
    parts: ["Text Field", "Select", "Tag Input", "Switch", "Button"],
    Scene: FormScene,
  },
  inbox: {
    tab: "Inbox",
    title: "Inboxes that ask for a decision",
    text: "Two-answer decisions and a summary of what moved, ready for a dashboard.",
    parts: ["Decision Inbox", "Change Summary"],
    Scene: InboxScene,
  },
} as const
type SceneKey = keyof typeof scenes

// A terminal that types the install command for the scene's components, then reports.
function Terminal({ parts }: { parts: readonly string[] }) {
  const command = `pnpm dlx shadcn@latest add ${[...new Set(parts)].map((p) => `@stylebase/${slug(p)}`).join(" ")}`
  const [typed, setTyped] = React.useState(0)
  React.useEffect(() => {
    const timer = window.setInterval(() => {
      setTyped((n) => {
        if (n >= command.length + 24) window.clearInterval(timer)
        return n + 2
      })
    }, 22)
    return () => window.clearInterval(timer)
  }, [command])
  const done = typed > command.length + 10

  return (
    <div className="home-term">
      <div className="home-term__bar">
        <span className="home-dots" aria-hidden>
          <i />
          <i />
          <i />
        </span>
        zsh · acme
      </div>
      <pre className="home-term__body">
        <span className="text-[var(--doc-subtle)]">~/acme $ </span>
        {command.slice(0, typed)}
        {!done && <span className="home-caret" />}
        {done && (
          <>
            {"\n"}
            <span className="home-line text-[var(--doc-muted)]">
              ✔ Wrote {new Set(parts).size} files to components/ui/
            </span>
            {"\n"}
            <span className="home-line text-success">
              Done. Import them and render.
            </span>
            {"\n"}
            <span className="text-[var(--doc-subtle)]">~/acme $ </span>
            <span className="home-caret" />
          </>
        )}
      </pre>
    </div>
  )
}

function Product() {
  const [scene, setScene] = React.useState<SceneKey>("agent")
  const [active, setActive] = React.useState<string | null>(null)
  // Whether the last pointer was a finger or pen; then leaving or blurring keeps the frame.
  const touched = React.useRef(false)
  // A chip tapped while not yet inspected only inspects; the next tap opens its docs.
  const armed = React.useRef(false)
  const release = React.useCallback(() => {
    if (!touched.current) setActive(null)
  }, [])
  const { Scene, ...meta } = scenes[scene]
  const head = useReveal<HTMLElement>()
  const stage = useReveal<HTMLDivElement>()

  return (
    <InspectContext.Provider value={{ active, setActive, release }}>
      <section
        className="home-section home-product"
        onPointerDownCapture={(e) =>
          (touched.current = e.pointerType !== "mouse")
        }
        onPointerOverCapture={(e) =>
          e.pointerType === "mouse" && (touched.current = false)
        }
      >
        <header ref={head} className="home-reveal home-section__head">
          <h2 className="home-h2">
            Real screens,
            <br />
            made of real parts
          </h2>
          <p className="home-sub">
            Every window below is built only from Stylebase components.{" "}
            <Say hover="Point at" touch="Tap" /> a part to inspect it in place,
            then copy the command that installs it.
          </p>
        </header>

        <div ref={stage} className="home-reveal home-product__grid">
          <aside className="home-product__copy">
            <h3 className="home-h3">{meta.title}</h3>
            <p className="text-[15px] leading-6 text-[var(--doc-muted)]">
              {meta.text}
            </p>
            <span className="home-eyebrow mt-3">Parts in this window</span>
            <ul className="flex flex-wrap gap-1.5">
              {meta.parts.map((name) => (
                <li key={name}>
                  <Link
                    href={`/docs/components/${slug(name)}`}
                    className="home-chip"
                    data-active={active === name || undefined}
                    onPointerEnter={(e) =>
                      e.pointerType === "mouse" && setActive(name)
                    }
                    onPointerLeave={release}
                    onPointerDown={(e) =>
                      (armed.current =
                        e.pointerType !== "mouse" && active !== name)
                    }
                    onClick={(e) => {
                      if (!armed.current) return
                      armed.current = false
                      e.preventDefault()
                      setActive(name)
                    }}
                    onFocus={() => setActive(name)}
                    onBlur={release}
                  >
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
            <Link href="/docs/components" className="home-more">
              All {count("Components")} components{" "}
              <ArrowRightIcon className="size-3.5" />
            </Link>
          </aside>

          <div className="home-stack">
            <span className="home-caption">
              {meta.parts.length} components · 0 custom CSS
            </span>
            <div className="home-window">
              <div className="home-window__bar">
                <span className="home-dots" aria-hidden>
                  <i />
                  <i />
                  <i />
                </span>
                <span className="font-medium">Acme</span>
                <SegmentedControl
                  aria-label="Screen"
                  variant="tray"
                  size="sm"
                  value={scene}
                  onChange={(value) => setScene(value as SceneKey)}
                  options={(Object.keys(scenes) as SceneKey[]).map((value) => ({
                    value,
                    label: scenes[value].tab,
                  }))}
                />
              </div>
              <div key={scene} className="home-window__body home-swap">
                <Scene />
              </div>
            </div>
            <Terminal key={scene} parts={meta.parts} />
          </div>
        </div>
      </section>
    </InspectContext.Provider>
  )
}

/* ---------- Shared section pieces ---------- */

function SectionHead({
  title,
  children,
}: {
  title: React.ReactNode
  children: React.ReactNode
}) {
  const ref = useReveal<HTMLElement>()
  return (
    <header ref={ref} className="home-reveal home-section__head">
      <h2 className="home-h2">{title}</h2>
      <p className="home-sub">{children}</p>
    </header>
  )
}

// A captioned frame around a live item, linking to its docs page.
function Tile({
  name,
  href,
  caption,
  sample,
  className,
  children,
}: {
  name: string
  href: string
  caption: React.ReactNode
  // Marks logos and quotes as placeholder content, not real customers.
  sample?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <figure className={cn("home-tile", className)}>
      <div className="home-tile__stage">
        {children}
        {sample && (
          <Badge size="md" className="home-tile__sample">
            Sample content
          </Badge>
        )}
      </div>
      <figcaption className="home-tile__foot">
        <Link href={href} className="home-tile__name">
          {name}
        </Link>
        <span>{caption}</span>
      </figcaption>
    </figure>
  )
}

// The docs demo of an item, the same live preview its page shows.
function Demo({ name }: { name: string }) {
  const Live = demoFor(name)?.clean
  return Live ? <Live /> : null
}

/* ---------- Illustrations ---------- */

function Illustrations() {
  const grid = useReveal<HTMLDivElement>()
  return (
    <section className="home-section">
      <SectionHead
        title={
          <>
            Illustrations that
            <br />
            <span className="home-pixel">move when you do</span>
          </>
        }
      >
        {count("Illustrations")} animated scenes in plain SVG and CSS.{" "}
        <Say
          hover="Hover them, click them, follow them with the pointer."
          touch="Tap them and watch them answer."
        />{" "}
        They read your tokens, so they sit right in light and dark.
      </SectionHead>
      <div ref={grid} className="home-reveal home-bento">
        <Tile
          name="Integration Beam"
          href="/docs/illustrations/integration-beam"
          caption={
            <Say
              hover="Hover a tool to focus it, click to pause"
              touch="Tap a tool to pause its beam"
            />
          }
          className="home-bento__wide"
        >
          <Demo name="integration-beam" />
        </Tile>
        <Tile
          name="Glow Cloud"
          href="/docs/illustrations/glow-cloud"
          caption={
            <Say
              hover="Follows your pointer, winks on click"
              touch="Bounces and winks when you tap it"
            />
          }
        >
          <GlowCloud background={false} className="w-full max-w-[260px]" />
        </Tile>
        <Tile
          name="Model Wheel"
          href="/docs/illustrations/model-wheel"
          caption="Model names on a turning drum"
        >
          <Demo name="model-wheel" />
        </Tile>
        <Tile
          name="Layer Stack"
          href="/docs/illustrations/layer-stack"
          caption="Pick an entry to lift its layer"
          className="home-bento__wide"
        >
          <Demo name="layer-stack" />
        </Tile>
      </div>
      <div className="mt-8 flex justify-center">
        <Link href="/docs/illustrations" className="home-more">
          All {count("Illustrations")} illustrations{" "}
          <ArrowRightIcon className="size-3.5" />
        </Link>
      </div>
    </section>
  )
}

/* ---------- Motion ---------- */

const revenues = [48210, 61904, 73550, 128400, 9875, 250030]

function Motion() {
  const [revenue, setRevenue] = React.useState(0)
  const [reveal, setReveal] = React.useState(0)
  const [loading, setLoading] = React.useState(true)
  const grid = useReveal<HTMLDivElement>()

  return (
    <section className="home-section">
      <SectionHead title="Motion with a reason">
        Small effects for the moments that matter: a number that changed, text
        that arrives, a screen that is still loading. Press the controls and
        watch them run.
      </SectionHead>
      <div ref={grid} className="home-reveal home-motion">
        <Tile
          name="Number Ticker"
          href="/docs/motion/number-ticker"
          caption="Every digit rolls to its new value"
        >
          <div className="flex flex-col items-center gap-5">
            <span className="text-[52px] leading-none font-semibold tracking-[-0.04em] tabular-nums">
              <NumberTicker
                value={revenues[revenue]}
                format={{
                  style: "currency",
                  currency: "USD",
                  maximumFractionDigits: 0,
                }}
                locale="en-US"
              />
            </span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => setRevenue((revenue + 1) % revenues.length)}
            >
              New value
            </Button>
          </div>
        </Tile>
        <Tile
          name="Text Reveal"
          href="/docs/motion/text-reveal"
          caption="Word by word, out of a soft blur"
        >
          <div className="flex flex-col items-center gap-5 px-2 text-center">
            <TextReveal
              key={reveal}
              as="p"
              text="Each piece rises out of a soft blur as it arrives."
              className="max-w-[300px] text-[22px] leading-[30px] font-medium tracking-[-0.02em]"
            />
            <Button
              size="sm"
              variant="secondary"
              icon={<PlayIcon />}
              onClick={() => setReveal(reveal + 1)}
            >
              Replay
            </Button>
          </div>
        </Tile>
        <Tile
          name="Shimmer Loader"
          href="/docs/motion/shimmer-loader"
          caption="One light sweep across every block"
        >
          <div className="flex w-full max-w-[280px] flex-col gap-5">
            <div className="flex min-h-[92px] items-start gap-3">
              {loading ? (
                <>
                  <ShimmerBlock circle width={36} height={36} />
                  <div className="flex flex-1 flex-col gap-2 pt-1">
                    <ShimmerBlock height={10} width="70%" />
                    <ShimmerBlock height={10} />
                    <ShimmerBlock height={10} width="45%" />
                    <ShimmerText className="mt-1 text-[13px]">
                      Thinking…
                    </ShimmerText>
                  </div>
                </>
              ) : (
                <div className="home-pop flex flex-col gap-1 text-left">
                  <span className="font-medium">Northwind renewal</span>
                  <span className="text-[var(--doc-muted)]">
                    Trial ends Friday. Send the check-in today.
                  </span>
                </div>
              )}
            </div>
            <Switch
              checked={loading}
              onChange={(event) => setLoading(event.target.checked)}
              label="Loading"
            />
          </div>
        </Tile>
      </div>
    </section>
  )
}

/* ---------- Theming ---------- */

const radii = {
  sharp: { label: "Sharp", sm: 2, md: 3, lg: 4 },
  calm: { label: "Calm", sm: 5, md: 7, lg: 10 },
  round: { label: "Round", sm: 8, md: 12, lg: 18 },
} as const
type Radius = keyof typeof radii

const accents = [
  { name: "Main", value: null },
  { name: "Blue", value: "#0190fe" },
  { name: "Purple", value: "#a651f0" },
  { name: "Green", value: "#1e8a4f" },
  { name: "Orange", value: "#f28a2e" },
] as const

function Theming() {
  const [radius, setRadius] = React.useState<Radius>("calm")
  const [accent, setAccent] = React.useState<string | null>(null)
  const [agree, setAgree] = React.useState(true)
  const r = radii[radius]
  const vars = {
    "--sb-radius-sm": `${r.sm}px`,
    "--sb-radius": `${r.md}px`,
    "--sb-radius-lg": `${r.lg}px`,
    ...(accent ? { "--sb-primary": accent, "--sb-on-primary": "#fff" } : {}),
  }
  const css = Object.entries(vars)
    .map(([key, value]) => `  ${key}: ${value};`)
    .join("\n")
  const stage = useReveal<HTMLDivElement>()

  return (
    <section className="home-section">
      <SectionHead title="Your brand in a few variables">
        Every component reads the same handful of CSS variables. Change them
        once and the whole set follows, in light and dark. Try it.
      </SectionHead>
      <div ref={stage} className="home-reveal home-theme">
        <div className="home-theme__controls">
          <span className="home-eyebrow">Radius</span>
          <SegmentedControl
            aria-label="Radius"
            variant="tray"
            value={radius}
            onChange={(value) => setRadius(value as Radius)}
            options={(Object.keys(radii) as Radius[]).map((value) => ({
              value,
              label: radii[value].label,
            }))}
          />
          <span className="home-eyebrow mt-4">Primary</span>
          <div
            className="flex gap-2"
            role="radiogroup"
            aria-label="Primary color"
          >
            {accents.map((a) => (
              <button
                key={a.name}
                type="button"
                role="radio"
                aria-checked={accent === a.value}
                aria-label={a.name}
                title={a.name}
                className="home-swatch"
                style={
                  {
                    "--swatch": a.value ?? "var(--doc-text)",
                  } as React.CSSProperties
                }
                onClick={() => setAccent(a.value)}
              />
            ))}
          </div>
          <pre className="home-code">{`.app {\n${css}\n}`}</pre>
        </div>
        <div className="home-theme__card" style={vars as React.CSSProperties}>
          <div className="flex items-center justify-between gap-3">
            <span className="text-[15px] font-semibold">Invite your team</span>
            <Badge tone="purple" size="md">
              Pro
            </Badge>
          </div>
          <TextField label="Email" placeholder="ana@acme.co" />
          <Select
            label="Role"
            defaultValue="editor"
            options={[
              { value: "viewer", label: "Viewer" },
              { value: "editor", label: "Editor" },
              { value: "admin", label: "Admin" },
            ]}
          />
          <Checkbox
            checked={agree}
            onChange={(event) => setAgree(event.target.checked)}
            label="Send a welcome email"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary">Cancel</Button>
            <Button>Send invite</Button>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- Agents ---------- */

const clients = ["claude", "cursor", "vscode", "codex"] as const
type Client = (typeof clients)[number]

function Agents() {
  const [client, setClient] = React.useState<Client>("claude")
  const command = `pnpm dlx shadcn@latest mcp init --client ${client}`
  const stage = useReveal<HTMLDivElement>()
  return (
    <section className="home-section">
      <SectionHead title="Your coding agent already knows it">
        Connect the shadcn MCP server and your agent can browse the registry,
        install items and follow the system's rules. Ask in plain words, get
        real components.
      </SectionHead>
      <div ref={stage} className="home-reveal home-agents">
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-2" aria-hidden>
            {(["claude", "chatgpt", "cursor", "v0"] as const).map((id) => (
              <span key={id} className="home-tool">
                <svg viewBox="0 0 24 24">
                  <use href={`/tool-icons.svg#${id}`} />
                </svg>
              </span>
            ))}
          </div>
          <SegmentedControl
            aria-label="Agent"
            variant="underline"
            size="sm"
            value={client}
            onChange={(value) => setClient(value as Client)}
            options={clients.map((value) => ({ value, label: value }))}
          />
          <div className="doc-command home-command w-full">
            <code className="min-w-0 flex-1 text-left">
              <span className="doc-command__prompt">$ </span>
              {command}
            </code>
            <CopyButton text={command} />
          </div>
          <p className="home-prompt">
            "Show me the components in the @stylebase registry."
          </p>
          <Link href="/docs/using-with-ai" className="home-more">
            Using with AI <ArrowRightIcon className="size-3.5" />
          </Link>
        </div>
        <Tile
          name="Agent Team"
          href="/docs/illustrations/agent-team"
          caption="The prompt types itself, then branches out"
        >
          <AgentTeam
            prompt="Build a team to work my inbound pipeline"
            members={[
              {
                role: "Lead Researcher",
                avatar: "/avatars/lena.jpg",
                tools: ["linkedin", "hubspot"],
              },
              {
                role: "Inbound Qualifier",
                avatar: "/avatars/theo.jpg",
                tools: ["hubspot", "slack"],
              },
              {
                role: "Outbound SDR",
                avatar: "/avatars/noah.jpg",
                tools: ["gmail", "salesforce"],
              },
            ]}
            className="w-full max-w-[520px]"
          />
        </Tile>
      </div>
    </section>
  )
}

/* ---------- Blocks ---------- */

function Blocks() {
  const stage = useReveal<HTMLDivElement>()
  return (
    <section className="home-section">
      <SectionHead title="Landing sections, ready to drop in">
        Blocks are whole sections built from the same parts.{" "}
        <Say
          hover="Hover to slow them down, drag to scrub."
          touch="Swipe to scrub, let go to fling."
        />{" "}
        Swap in your own logos and quotes.
      </SectionHead>
      <div ref={stage} className="home-reveal flex flex-col gap-6">
        <Tile
          name="Logo Marquee"
          href="/docs/blocks/logo-marquee"
          caption={
            <Say hover="Eases to a stop on hover" touch="Swipe it sideways" />
          }
          sample
        >
          <div className="w-full">
            <Demo name="logo-marquee" />
          </div>
        </Tile>
        <Tile
          name="Testimonial Wall"
          href="/docs/blocks/testimonial-wall"
          caption="Columns scroll both ways"
          sample
          className="home-tile--tall"
        >
          <div className="w-full">
            <Demo name="testimonial-wall" />
          </div>
        </Tile>
      </div>
    </section>
  )
}

/* ---------- Closing ---------- */

function Closing() {
  const ref = useReveal<HTMLElement>()
  return (
    <section ref={ref} className="home-reveal home-section home-closing">
      <GridBackground
        size={48}
        fade={70}
        speed={4}
        color="var(--doc-border)"
        className="home-hero__grid"
      />
      <h2 className="home-h2">
        Start with one file.
        <br />
        <span className="home-pixel">Keep it forever.</span>
      </h2>
      <p className="home-sub">
        Free and open source. Add the style, then any item by name.
      </p>
      <div className="flex flex-wrap justify-center gap-3">
        <Button
          size="lg"
          iconRight={<ArrowRightIcon />}
          onClick={() => navigate("/docs/installation")}
        >
          Get started
        </Button>
        <Button
          size="lg"
          variant="secondary"
          onClick={() => navigate("/docs/components")}
        >
          Browse components
        </Button>
      </div>
    </section>
  )
}

/* ---------- Footer ---------- */

function Footer() {
  const links = [
    ["/docs", "Docs"],
    ["/docs/installation", "Installation"],
    ["/docs/components", "Components"],
    ["/docs/illustrations", "Illustrations"],
    ["/docs/using-with-ai", "Using with AI"],
    ["/docs/changelog", "Changelog"],
  ] as const
  return (
    <footer className="home-footer">
      <div className="flex flex-col gap-2">
        <Logo />
        <span>Calm components you own. Free and open source.</span>
      </div>
      <nav className="flex flex-wrap gap-x-5 gap-y-2">
        {links.map(([href, label]) => (
          <Link key={href} href={href} className="home-footer__link">
            {label}
          </Link>
        ))}
      </nav>
      <span className="home-footer__credit">
        Made by{" "}
        <a href="https://github.com/husniramdani" className="doc__footer-link">
          husniramdani
        </a>
      </span>
    </footer>
  )
}

/* ---------- Page ---------- */

export default function HomePage() {
  React.useEffect(() => {
    document.title = "Stylebase · Calm components you own"
  }, [])

  return (
    <div className="home">
      <Header />
      <div className="home-frame">
        <Hero />
        <Product />
        <Illustrations />
        <Motion />
        <Theming />
        <Agents />
        <Blocks />
        <Closing />
        <Footer />
      </div>
    </div>
  )
}
