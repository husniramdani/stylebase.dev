import * as React from "react"
import {
  CheckIcon,
  CopyIcon,
  MoonIcon,
  SunIcon,
  Volume2Icon,
  VolumeXIcon,
} from "lucide-react"

import registry from "../../registry.json"
import {
  getSoundsEnabled,
  onSoundsChange,
  playSound,
  setSoundsEnabled,
} from "../../registry/stylebase/lib/sounds"
import { useTheme } from "@/components/theme-provider"
import { ports, useFramework } from "@/frameworks"
import { navigate } from "@/lib/router"
import { cn } from "@/lib/utils"

export function Link({ href, onClick, ...props }: React.ComponentProps<"a">) {
  return (
    <a
      href={href}
      onClick={(event) => {
        onClick?.(event)
        if (
          !href ||
          event.defaultPrevented ||
          event.button !== 0 ||
          event.metaKey ||
          event.ctrlKey ||
          event.shiftKey ||
          event.altKey
        )
          return
        event.preventDefault()
        navigate(href)
      }}
      {...props}
    />
  )
}

// Square ghost icon button for the docs chrome.
export function IconButton({
  className,
  ...props
}: React.ComponentProps<"button">) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex size-6 shrink-0 items-center justify-center rounded-lg text-muted transition-colors outline-none hover:bg-subtle hover:text-main focus-visible:ring-2 focus-visible:ring-focus [&_svg]:pointer-events-none [&_svg]:size-3.5",
        className
      )}
      {...props}
    />
  )
}

export function CodeBlock({ children }: { children: string }) {
  const [copied, setCopied] = React.useState(false)

  return (
    <div
      className={cn(
        "flex max-w-full gap-2 rounded-lg bg-subtle pr-1 pl-3 shadow-[inset_0_0_0_0.5px_var(--sui-border)]",
        // A sample of several lines, such as a native import, keeps its lines and the copy button at the top
        children.includes("\n")
          ? "items-start py-2 leading-5"
          : "items-center py-1"
      )}
    >
      <code className="min-w-0 flex-1 [scrollbar-width:none] overflow-x-auto font-mono text-xs whitespace-pre">
        {children}
      </code>
      <IconButton
        aria-label="Copy command"
        onClick={() => {
          navigator.clipboard.writeText(children)
          setCopied(true)
          setTimeout(() => setCopied(false), 1500)
        }}
      >
        {copied ? <CheckIcon /> : <CopyIcon />}
      </IconButton>
    </div>
  )
}

// A docs page. With `item`, the title, description and install command come from registry.json.
export function Page({
  item,
  title,
  description,
  children,
}: {
  item?: string
  title?: string
  description?: string
  children: React.ReactNode
}) {
  const meta = registry.items.find((entry) => entry.name === item)
  // A port that ships this item as it is (the agent skill) installs it with its own CLI
  const port = ports[useFramework()]
  const command =
    (item && port?.shared?.includes(item)
      ? port.addCommand?.(item, "pnpm dlx")
      : undefined) ?? `pnpm dlx shadcn@latest add @stylebase/${item}`

  return (
    <article className="flex flex-col gap-10">
      <header className="-mb-3 flex flex-col gap-2">
        <h1 className="text-2xl leading-8 font-semibold tracking-[-0.5px]">
          {title ?? meta?.title}
        </h1>
        {(description ?? meta?.description) && (
          <p className="max-w-xl text-muted">
            {description ?? meta?.description}
          </p>
        )}
        {item && (
          <div className="mt-2">
            <CodeBlock>{command}</CodeBlock>
          </div>
        )}
      </header>
      {children}
    </article>
  )
}

export function Example({
  title,
  className,
  children,
}: {
  title: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-2.5">
      <h2 className="text-xs font-medium text-muted">{title}</h2>
      <div
        className={cn(
          "flex min-h-28 flex-wrap items-center gap-3 rounded-xl bg-surface p-6 shadow-card",
          className
        )}
      >
        {children}
      </div>
    </section>
  )
}

// A titled block of a written docs page.
export function Section({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  )
}

// Body text for written pages: paragraphs, lists and inline code.
export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 leading-relaxed text-muted [&_code]:rounded [&_code]:bg-subtle [&_code]:px-1 [&_code]:py-px [&_code]:font-mono [&_code]:text-xs [&_code]:whitespace-nowrap [&_code]:text-main [&_li]:pl-1 [&_ol]:list-decimal [&_ol]:pl-5 [&_strong]:font-medium [&_strong]:text-main [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5 [&_ul]:pl-5 [&_ul]:marker:text-border-strong">
      {children}
    </div>
  )
}

// Secondary text in token lists: section labels, token names and values.
export const subtle = "text-main/[0.62] dark:text-main/[0.57]"

// Hairline ring for previews inside token lists.
export const hairline =
  "shadow-[inset_0_0_0_1px_rgba(10,10,10,0.055)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.05)]"

// A card of token rows. Lists of three or more rows get a fill on every other row.
export function TokenList({
  title,
  children,
}: {
  title?: string
  children: React.ReactNode
}) {
  return (
    <section>
      {title && (
        <h2 className={cn("mb-2 ml-0.5 font-medium", subtle)}>{title}</h2>
      )}
      <div
        className={cn(
          "overflow-hidden rounded-[12px] bg-surface p-[3px] shadow-[0_0_0_1px_rgba(10,10,10,0.055),0_1px_2px_rgba(0,0,0,0.03)] dark:bg-[#19191b] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.05),0_1px_2px_rgba(0,0,0,0.03)]",
          React.Children.count(children) > 2 &&
            "[&>*:nth-child(even)]:bg-black/[0.024] dark:[&>*:nth-child(even)]:bg-white/[0.03]"
        )}
      >
        {children}
      </div>
    </section>
  )
}

// One token: a 40px preview, its name over the token, and an optional value on the right.
// On phones a long value wraps, since a touch screen can't show the title tooltip.
export function TokenRow({
  preview,
  name,
  token,
  value,
}: {
  preview: React.ReactNode
  name: string
  token: string
  value?: string
}) {
  return (
    <div className="grid grid-cols-[40px_minmax(0,1fr)_auto] items-center gap-3.5 rounded-[9px] py-2 pr-[13px] pl-[9px] leading-[18.571px]">
      <div className="grid size-10 place-items-center">{preview}</div>
      <div className="grid min-w-0">
        <span className="text-[13.5px] font-medium">{name}</span>
        <span className={cn("truncate text-xs leading-[inherit]", subtle)}>
          {token}
        </span>
      </div>
      {value && (
        <span
          title={value}
          className={cn(
            "max-w-28 text-right text-xs leading-[inherit] sm:max-w-60 sm:truncate",
            subtle
          )}
        >
          {value}
        </span>
      )}
    </div>
  )
}

// Re-renders when the theme class on <html> changes, so the values match light or dark.
export function useThemeClass() {
  return React.useSyncExternalStore(
    (onChange) => {
      const observer = new MutationObserver(onChange)
      observer.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ["class"],
      })
      return () => observer.disconnect()
    },
    () => document.documentElement.className
  )
}

function hexToRgba(hex: string) {
  if (hex.length <= 5)
    hex = "#" + [...hex.slice(1)].map((digit) => digit + digit).join("")
  if (hex.length === 7) return hex.toLowerCase()
  const [r, g, b, a] = [1, 3, 5, 7].map((i) =>
    parseInt(hex.slice(i, i + 2), 16)
  )
  return `rgba(${r}, ${g}, ${b}, ${Math.round((a / 255) * 100) / 100})`
}

// The built CSS is minified (#fff3, .5px). Show values the way they're written:
// colors with alpha as rgba(), solid colors as 6-digit hex, and a 0 before decimals.
export function formatValue(value: string) {
  return value
    .trim()
    .replace(/#[0-9a-f]{3,8}\b/gi, hexToRgba)
    .replace(/(^|[\s(,])\.(\d)/g, "$10.$2")
}

export function Logo() {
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

export function ThemeSwitch() {
  const { setTheme } = useTheme()
  const option =
    "flex size-6 items-center justify-center rounded-full text-muted transition-colors hover:text-main [&_svg]:size-3.5"

  return (
    <div className="flex rounded-full bg-subtle p-0.5 shadow-[inset_0_0_0_0.5px_var(--sui-border)]">
      <button
        aria-label="Light theme"
        onClick={() => setTheme("light")}
        className={cn(
          option,
          "bg-surface text-main shadow-card dark:bg-transparent dark:text-muted dark:shadow-none"
        )}
      >
        <SunIcon />
      </button>
      <button
        aria-label="Dark theme"
        onClick={() => setTheme("dark")}
        className={cn(
          option,
          "dark:bg-surface dark:text-main dark:shadow-card"
        )}
      >
        <MoonIcon />
      </button>
    </div>
  )
}

// Whether interaction sounds are on, and a toggle for the header switch and the home phone menu.
export function useSounds() {
  const on = React.useSyncExternalStore(onSoundsChange, getSoundsEnabled)
  const toggle = () => {
    // Turning sounds off ticks on its own, as sounds are still on; turning them on ticks here
    if (!on) playSound("tick")
    setSoundsEnabled(!on)
  }
  return [on, toggle] as const
}

// Turns interaction sounds on and off. Off until someone turns them on; the site keeps the choice.
export function SoundSwitch() {
  const [on, toggle] = useSounds()

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label="Interaction sounds"
      title={on ? "Sounds on" : "Sounds off"}
      data-sound="tick"
      onClick={toggle}
      className={cn(
        "flex size-7 items-center justify-center rounded-full bg-subtle shadow-[inset_0_0_0_0.5px_var(--sui-border)] transition-colors outline-none hover:text-main focus-visible:ring-2 focus-visible:ring-focus [&_svg]:size-3.5",
        on ? "text-main" : "text-muted"
      )}
    >
      {on ? <Volume2Icon /> : <VolumeXIcon />}
    </button>
  )
}
