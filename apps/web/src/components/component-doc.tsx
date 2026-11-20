import * as React from "react"
import {
  CheckIcon,
  CodeXmlIcon,
  CopyIcon,
  EyeIcon,
  FileCodeIcon,
} from "lucide-react"

import registry from "../../registry.json"
import { ForeignDemo, NativeShots } from "@/components/component-page"
import { Link } from "@/components/docs"
import { FrameworkPicker } from "@/components/framework-picker"
import {
  isNative,
  ports,
  shownFor,
  useFramework,
  usePortFiles,
  type Framework,
} from "@/frameworks"
import { cn } from "@/lib/utils"
import { routes } from "@/routes"

// Building blocks for component pages: header, live preview, install, code, API tables.

/** The framework this item's page shows: the reader's choice when the item has it, else React */
export function useItemFramework(item: string): Framework {
  return shownFor(useFramework(), item)
}

/** The example file name for a framework: example.tsx, example.vue, example.svelte, Example.swift, Example.kt */
export const exampleFile = (framework: Framework) =>
  ({
    react: "example.tsx",
    vue: "example.vue",
    svelte: "example.svelte",
    swiftui: "Example.swift",
    compose: "Example.kt",
  })[framework]

/** The line that adds an item; undefined while a port only installs by copying */
const addCommand = (framework: Framework, item: string, run: string) =>
  framework === "react"
    ? `${run} shadcn@latest add @stylebase/${item}`
    : ports[framework]?.addCommand?.(item, run)

const muted = "text-main/[0.62] dark:text-main/[0.57]"
const frame =
  "rounded-[12px] bg-surface p-[3px] shadow-[0_0_0_1px_#e5e5e5] dark:bg-[#19191b] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
const well = "rounded-[9px] bg-[#f9f9f9] dark:bg-white/[0.03]"
const raised =
  "bg-surface text-main shadow-[0_1px_2px_rgba(0,0,0,0.08),0_0_0_0.5px_rgba(0,0,0,0.06)] dark:bg-white/[0.1] dark:shadow-none"

function useCopy(text: string) {
  const [copied, setCopied] = React.useState(false)
  return [
    copied,
    () => {
      navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    },
  ] as const
}

// Pill tabs: the Preview/Code switch and the package manager switch.
function Pills<T extends string>({
  value,
  options,
  onChange,
  size = "md",
}: {
  value: T
  options: readonly { value: T; label: React.ReactNode }[]
  onChange: (value: T) => void
  size?: "sm" | "md"
}) {
  return (
    <div
      role="tablist"
      className={cn(
        "inline-flex rounded-full bg-black/[0.04] p-[3px] dark:bg-white/[0.06]",
        "gap-0.5"
      )}
    >
      {options.map((option) => (
        <button
          key={option.value}
          role="tab"
          aria-selected={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            "inline-flex items-center rounded-full transition-colors outline-none focus-visible:ring-2 focus-visible:ring-focus [&_svg]:size-3.5",
            size === "md"
              ? "h-[30px] gap-1.5 px-3 font-medium"
              : "h-6 px-2.5 text-[12.5px]",
            option.value === value ? raised : cn(muted, "hover:text-main")
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}

function CopyButton({ text, label }: { text: string; label?: boolean }) {
  const [copied, copy] = useCopy(text)
  return (
    <button
      onClick={copy}
      aria-label="Copy to clipboard"
      className={cn(
        "inline-flex h-7 shrink-0 items-center justify-center gap-1.5 rounded-full transition-colors outline-none hover:bg-black/[0.04] hover:text-main focus-visible:ring-2 focus-visible:ring-focus dark:hover:bg-white/[0.06] [&_svg]:size-3.5",
        label ? "px-2.5 text-[12.5px] font-medium" : "w-7",
        muted
      )}
    >
      {copied ? <CheckIcon /> : <CopyIcon />}
      {label && (copied ? "Copied" : "Copy")}
    </button>
  )
}

// A small TSX highlighter: enough for short examples, no dependency.
const TOKEN =
  /(\/\/.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|`[^`]*`)|(<\/?)([A-Za-z][\w.]*)|\b(import|from|export|default|function|return|const|let|type|interface|extends|as)\b|([A-Za-z_][\w-]*)(?==)|([{}()[\];,.<>/=])/gm

const tokenClass = {
  comment: "text-main/40",
  string: "text-[#16794a] dark:text-[#7dcf9f]",
  tag: "text-[#6d3fd1] dark:text-[#b98af0]",
  keyword: "text-[#c0245c] dark:text-[#f08ab2]",
  attr: "text-[#0b5fc7] dark:text-[#6fb6ff]",
  punct: "text-main/45",
}

function highlight(line: string) {
  const out: React.ReactNode[] = []
  let last = 0
  for (const m of line.matchAll(TOKEN)) {
    if (m.index > last) out.push(line.slice(last, m.index))
    const push = (text: string, kind: keyof typeof tokenClass) =>
      out.push(
        <span key={out.length} className={tokenClass[kind]}>
          {text}
        </span>
      )
    if (m[1]) push(m[1], "comment")
    else if (m[2]) push(m[2], "string")
    else if (m[3]) {
      push(m[3], "punct")
      push(m[4], "tag")
    } else if (m[5]) push(m[5], "keyword")
    else if (m[6]) push(m[6], "attr")
    else push(m[7], "punct")
    last = m.index + m[0].length
  }
  out.push(line.slice(last))
  return out
}

function CodeLines({ code }: { code: string }) {
  const lines = code.replace(/\n$/, "").split("\n")
  return (
    <pre
      className={cn(
        well,
        "overflow-x-auto px-4 py-3.5 font-sans text-[12.5px] leading-[21px]"
      )}
    >
      <code className="grid">
        {lines.map((line, index) => (
          <span key={index} className="flex">
            <span
              className={cn(
                "mr-4 w-6 shrink-0 text-right tabular-nums select-none",
                "text-main/35"
              )}
            >
              {index + 1}
            </span>
            <span className="whitespace-pre">{highlight(line)}</span>
          </span>
        ))}
      </code>
    </pre>
  )
}

// A titled code file with a copy button.
export function CodeFile({
  code,
  file = "example.tsx",
}: {
  code: string
  file?: string
}) {
  return (
    <div className={frame}>
      <div className="flex h-10 items-center justify-between pr-[3px] pl-[11px]">
        <span className={cn("flex items-center gap-1.5 text-[12.5px]", muted)}>
          <FileCodeIcon className="size-3.5" />
          {file}
        </span>
        <CopyButton text={code} label />
      </div>
      <CodeLines code={code} />
    </div>
  )
}

// Title, lead and one-line install command.
export function ComponentHeader({ item }: { item: string }) {
  const meta = registry.items.find((entry) => entry.name === item)
  const framework = useItemFramework(item)
  const command = addCommand(framework, item, "pnpm dlx")
  return (
    <header>
      <h1 className="text-[32px] leading-[44px] font-semibold tracking-[-0.8px]">
        {meta?.title}
      </h1>
      <p className={cn("max-w-[756px] pt-2 text-base leading-6", muted)}>
        {meta?.description}
      </p>
      {command && (
        <div className="pt-4">
          <div className="inline-flex h-[34px] max-w-full items-center gap-2 rounded-[10px] bg-black/[0.04] pr-1 pl-3 shadow-[inset_0_0_0_1px_rgba(10,10,10,0.1)] dark:bg-white/[0.04] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]">
            <code className="min-w-0 [scrollbar-width:none] overflow-x-auto font-sans text-[12.5px] whitespace-nowrap">
              {/* A native package line isn't a shell command */}
              {!isNative(framework) && (
                <span className="mr-1 text-main/40 select-none">$</span>
              )}
              {command}
            </code>
            <CopyButton text={command} />
          </div>
        </div>
      )}
      <FrameworkPicker has={(id) => shownFor(id, item) === id} item={item} />
    </header>
  )
}

// The live preview: Preview/Code tabs, a copy button, and the stage.
export function Preview({
  item,
  code,
  children,
}: {
  item: string
  /** The code of the preview, in the framework the page shows */
  code: string
  /** The React preview; another framework mounts its own demo of the item, a native one shows its snapshot images */
  children: React.ReactNode
}) {
  const framework = useItemFramework(item)
  const portFiles = usePortFiles(framework)
  const loading = framework !== "react" && !portFiles
  const mount = portFiles?.demos[item]
  const shots = portFiles?.shots?.[item]
  const [tab, setTab] = React.useState<"preview" | "code">("preview")
  const [copied, copy] = useCopy(code)

  return (
    <section className="pt-6">
      <div className="flex items-center justify-between gap-3 pt-1.5 pb-3">
        <Pills
          value={tab}
          onChange={setTab}
          options={[
            {
              value: "preview",
              label: (
                <>
                  <EyeIcon /> Preview
                </>
              ),
            },
            {
              value: "code",
              label: (
                <>
                  <CodeXmlIcon /> Code
                </>
              ),
            },
          ]}
        />
        <div className="flex items-center gap-2.5">
          <button
            onClick={copy}
            className="inline-flex h-[30px] items-center gap-1.5 rounded-lg bg-primary px-2.5 font-medium text-on-primary transition-colors outline-none hover:bg-primary/85 focus-visible:ring-2 focus-visible:ring-focus [&_svg]:size-3.5"
          >
            {copied ? <CheckIcon /> : <CopyIcon />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>
      {tab === "preview" ? (
        <div
          className={cn(
            "grid min-h-[520px] place-items-center rounded-[18px] bg-[#fafafa] p-[45px] shadow-[inset_0_0_0_1px_rgba(10,10,10,0.1)] dark:bg-[#161617] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.08)]",
            shots && "place-items-[start_stretch] p-5"
          )}
        >
          {shots ? (
            <NativeShots key={framework} shots={shots} framework={framework} />
          ) : (
            <div
              key={framework}
              className="flex flex-col items-center gap-[22px]"
            >
              {loading ? null : mount ? (
                <ForeignDemo mount={mount} />
              ) : (
                children
              )}
            </div>
          )}
        </div>
      ) : (
        <CodeFile code={code} file={exampleFile(framework)} />
      )}
    </section>
  )
}

// A labelled row of demos inside the preview stage.
export function PreviewGroup({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <section className="flex flex-col items-center gap-2.5">
      <h4 className={muted}>{label}</h4>
      <div className="flex flex-wrap items-center justify-center gap-2.5">
        {children}
      </div>
    </section>
  )
}

export function DocSection({
  title,
  children,
}: {
  title: string
  children: React.ReactNode
}) {
  return (
    <section className="pt-12">
      <h2 className="pb-2 text-xl leading-6 font-semibold tracking-[-0.4px]">
        {title}
      </h2>
      {children}
    </section>
  )
}

export function DocH3({ children }: { children: React.ReactNode }) {
  return (
    <h3 className="py-2 text-sm leading-[18.571px] font-semibold">
      {children}
    </h3>
  )
}

export function DocText({ children }: { children: React.ReactNode }) {
  return <p className={cn("pb-3 text-sm leading-[22px]", muted)}>{children}</p>
}

export function DocList({ items }: { items: React.ReactNode[] }) {
  return (
    <ul
      className={cn(
        "mt-2 flex list-disc flex-col gap-2 pl-[18px] text-sm leading-[22px] marker:text-main/30",
        muted
      )}
    >
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  )
}

const managers = {
  pnpm: "pnpm dlx",
  npm: "npx",
  yarn: "yarn dlx",
  bun: "bunx --bun",
} as const

// CLI and manual installation, with a package manager switch.
export function Install({
  item,
  source,
  dependencies: reactDependencies,
}: {
  item: string
  /** The React source; another framework shows its own files */
  source: string
  /** The React dependencies; another framework lists its own */
  dependencies: string[]
}) {
  const framework = useItemFramework(item)
  const port = ports[framework]
  const native = isNative(framework)
  const portFiles = usePortFiles(framework)
  // A port's files are empty until its chunk loads
  const files = port
    ? (portFiles?.sources[item] ?? [])
    : [{ file: `components/ui/${item}.tsx`, code: source }]
  const dependencies = port
    ? (port.dependencies?.[item] ?? [])
    : reactDependencies
  const [tab, setTab] = React.useState<"cli" | "manual">("cli")
  const [pm, setPm] = React.useState<keyof typeof managers>("pnpm")
  const command =
    tab === "cli"
      ? (addCommand(framework, item, managers[pm]) ?? "")
      : `${pm === "npm" ? "npm install" : `${pm} add`} ${dependencies.join(" ")}`

  return (
    <>
      <div className="mb-3.5 flex gap-[18px] border-b border-black/10 dark:border-white/10">
        {(
          [
            ["cli", native ? "Package" : "CLI"],
            ["manual", "Manual"],
          ] as const
        )
          // A Swift package can't be copied in by hand: its fonts load from the package's own bundle
          .filter(([value]) => !(value === "manual" && framework === "swiftui"))
          .map(([value, label]) => (
            <button
              key={value}
              onClick={() => setTab(value)}
              aria-selected={tab === value}
              role="tab"
              className={cn(
                "-mb-px h-[34px] border-b font-medium transition-colors outline-none",
                tab === value
                  ? "border-main text-main"
                  : cn("border-transparent hover:text-main", muted)
              )}
            >
              {label}
            </button>
          ))}
      </div>
      {tab === "manual" &&
        (native ? (
          // A native port has no packages to add: the files and what the module needs
          <DocText>
            Copy the files below into {port?.dir(item)}. {port?.manualNote}
          </DocText>
        ) : (
          <DocText>
            Install the dependencies, then copy the source below.
          </DocText>
        ))}
      {!(native && tab === "manual") && (
        <div className={frame}>
          <div className="flex h-10 items-center justify-between px-[3px]">
            {native ? (
              // A package line is the same for every package manager
              <span className={cn("pl-2 text-[12.5px]", muted)}>
                {framework === "swiftui" ? "Package.swift" : "build.gradle.kts"}
              </span>
            ) : (
              <Pills
                size="sm"
                value={pm}
                onChange={setPm}
                options={Object.keys(managers).map((value) => ({
                  value: value as keyof typeof managers,
                  label: value,
                }))}
              />
            )}
            <CopyButton text={command} label />
          </div>
          <pre
            className={cn(
              well,
              "overflow-x-auto px-4 py-3.5 font-sans text-[12.5px] leading-[18.571px] whitespace-pre"
            )}
          >
            {command}
          </pre>
        </div>
      )}
      {tab === "manual" && (
        <div className="flex flex-col gap-3.5 pt-3.5">
          {files.map((f) => (
            <CodeFile
              key={f.file}
              code={f.code}
              file={port ? `${port.dir(item)}${f.file}` : f.file}
            />
          ))}
        </div>
      )}
    </>
  )
}

// Inline code chip used in tables.
export function Token({
  children,
  strong,
}: {
  children: React.ReactNode
  strong?: boolean
}) {
  return (
    <code
      className={cn(
        "rounded-[6px] bg-black/[0.04] [box-decoration-break:clone] px-1.5 py-px font-sans text-[12.5px] dark:bg-white/[0.06]",
        strong ? "text-main" : muted
      )}
    >
      {children}
    </code>
  )
}

const table = "w-full border-separate border-spacing-0 text-left leading-5"
const cell = "px-3.5 py-3 align-top first:rounded-l-[9px] last:rounded-r-[9px]"

export function PropsTable({
  head = ["Prop", "Type", "Default", "Description"],
  rows,
}: {
  /** A native port's tables say Parameter in place of Prop */
  head?: string[]
  rows: [
    prop: string,
    type: string[],
    fallback: string | null,
    description: string,
  ][]
}) {
  return (
    <div className={cn(frame, "overflow-x-auto")}>
      <table className={table}>
        <thead>
          <tr className={muted}>
            {head.map((h) => (
              <th key={h} className="h-10 px-3.5 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className={muted}>
          {rows.map(([prop, type, fallback, description], index) => (
            <tr
              key={prop}
              className={cn(
                index % 2 === 0 &&
                  "[&>td]:bg-[#f9f9f9] dark:[&>td]:bg-white/[0.03]"
              )}
            >
              <td className={cn(cell, "whitespace-nowrap")}>
                <Token strong>{prop}</Token>
              </td>
              <td className={cn(cell, "min-w-40")}>
                {type.map((t, i) => (
                  <React.Fragment key={t}>
                    {i > 0 && <span className="text-main/30"> | </span>}
                    <Token>{t}</Token>
                  </React.Fragment>
                ))}
              </td>
              <td className={cn(cell, "whitespace-nowrap")}>
                {fallback ? <Token>{fallback}</Token> : "–"}
              </td>
              <td className={cn(cell, "min-w-56")}>{description}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-6 items-center rounded-[6px] bg-surface px-2 font-sans text-xs font-medium text-main shadow-[0_0_0_1px_rgba(10,10,10,0.055),0_1px_1.5px_rgba(0,0,0,0.04)] dark:bg-white/[0.06] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]">
      {children}
    </kbd>
  )
}

export function KeyTable({
  rows,
}: {
  rows: [keys: string[], action: string][]
}) {
  return (
    <div className={frame}>
      <table className={table}>
        <tbody className={muted}>
          {rows.map(([keys, action]) => (
            <tr key={keys.join()}>
              <td className={cn(cell, "w-[220px]")}>
                {keys.map((key, i) => (
                  <React.Fragment key={key}>
                    {i > 0 && <span> or </span>}
                    <Kbd>{key}</Kbd>
                  </React.Fragment>
                ))}
              </td>
              <td className={cn(cell, "align-middle")}>{action}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Related({ items }: { items: string[] }) {
  return (
    <div className="grid gap-3.5 pt-2 sm:grid-cols-2">
      {items.map((name) => {
        const meta = registry.items.find((entry) => entry.name === name)
        return (
          <Link
            key={name}
            href={
              routes.find((r) => r.path.endsWith(`/${name}`))?.path ??
              `/docs/components/${name}`
            }
            className={cn(
              frame,
              "block p-4 transition-shadow hover:shadow-[0_0_0_1px_#d4d4d4] dark:hover:shadow-[0_0_0_1px_rgba(255,255,255,0.16)]"
            )}
          >
            <span className="block font-medium">{meta?.title}</span>
            <span className={cn("line-clamp-2", muted)}>
              {meta?.description}
            </span>
          </Link>
        )
      })}
    </div>
  )
}
