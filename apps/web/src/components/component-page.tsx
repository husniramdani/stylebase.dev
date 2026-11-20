import * as React from "react"
import { highlight } from "sugar-high"

import {
  CaretDownIcon,
  CodeIcon,
  CopyIcon,
  CrumbIcon,
  FileIcon,
  MoonIcon,
  PreviewIcon,
  ResetIcon,
  SunIcon,
  ViewIcon,
} from "@/components/doc-icons"
import { Link, useThemeClass } from "@/components/docs"
import { FrameworkPicker } from "@/components/framework-picker"
import { useTheme } from "@/components/theme-provider"
import {
  isNative,
  labelOf,
  ports,
  shownFor,
  useFramework,
  usePortFiles,
  type Framework,
  type Mount,
  type NativeShot,
  type PortFiles,
  type SourceFile,
} from "@/frameworks"
import { cn } from "@/lib/utils"
import { routes } from "@/routes"
import registry from "../../registry.json"

// A component page in the ported library: copy from src/docs/<name>.json, the live demo from
// src/demos/<name>.tsx and the two source files, in the style picked in the sidebar.

type Run =
  | string
  | { code: string; muted?: boolean }
  | { kbd: string; square?: boolean }
  | { muted: string }

// A block with `framework` shows only for that framework (or those frameworks); without it, for all of them
type Block = (
  | { list: Run[][] }
  | { p: Run[] }
  | { h3: string; code: boolean }
  | { code: { file: string; code: string } }
  | { example: { title: string; file: string; code: string } }
  | { props: { head: string[]; rows: Run[][][] } }
  | { keys: Run[][][] }
  | { related: string[] }
  | { install: true }
) & { framework?: Framework | Framework[] }

// Related cards show only items this site has, so the iOS and Android sites skip web-only ones
const showsFor = (block: Block, framework: Framework) =>
  (block.framework === undefined ||
    [block.framework].flat().includes(framework)) &&
  !("related" in block && !block.related.some(routeFor))

type LookDoc = { lead: string; sections: { h2: string; blocks: Block[] }[] }

export type ComponentDoc = {
  name: string
  title: string
  // Sidebar group the item belongs to; the first breadcrumb and its URL prefix
  section?: "Blocks" | "Illustrations" | "Motion"
  looks: { clean: LookDoc }
}

export type Demo = { clean: React.ComponentType }
export type Sources = { clean: string }

const docs = import.meta.glob<ComponentDoc>("../docs/*.json", {
  eager: true,
  import: "default",
})
const demos = import.meta.glob<Demo>("../demos/*.tsx", {
  eager: true,
  import: "default",
})

const docFor = (name: string) => docs[`../docs/${name}.json`]
export const demoFor = (name: string) => demos[`../demos/${name}.tsx`]

const routeFor = (name: string) =>
  routes.find((route) => route.path.endsWith(`/${name}`))

const addCommand = (name: string, run = "pnpm dlx") =>
  `${run} shadcn@latest add @stylebase/${name}`

/** The command or package line that adds the item; none for a port that only installs by copying */
const commandFor = (framework: Framework, name: string, run = "pnpm dlx") =>
  framework === "react"
    ? addCommand(name, run)
    : ports[framework]!.addCommand?.(name, run)

// A port's files are empty until its chunk loads
const filesFor = (
  framework: Framework,
  name: string,
  sources: Sources,
  portFiles: PortFiles | undefined
): SourceFile[] =>
  framework === "react"
    ? [{ file: `${name}.tsx`, code: sources.clean }]
    : (portFiles?.sources[name] ?? [])

/** All files as one text, for the Copy button and AI prompts */
const joined = (files: SourceFile[]) =>
  files.length === 1
    ? files[0].code
    : files.map((f) => `--- ${f.file} ---\n${f.code}`).join("\n\n")

function useCopy(text: string) {
  return () => navigator.clipboard.writeText(text)
}

function Inline({ runs }: { runs: Run[] }) {
  return runs.map((run, i) => {
    if (typeof run === "string") return run
    if ("code" in run)
      return (
        <code
          key={i}
          className={cn("doc-token", run.muted && "doc-token--muted")}
        >
          {run.code}
        </code>
      )
    if ("kbd" in run)
      return (
        <kbd key={i} className="doc-kbd" data-square={run.square || undefined}>
          {run.kbd}
        </kbd>
      )
    return (
      <span key={i} className="doc-muted">
        {run.muted}
      </span>
    )
  })
}

/**
 * The code font joins --> into an arrow, which hides the end of an HTML comment (every Vue and Svelte file has one).
 * Only that sequence is drawn as typed; => and -> keep their arrows
 */
const plainCommentEnd = (html: string) =>
  html.replace(
    /(?:<span[^>]*>-<\/span>){2}<span[^>]*>&gt;<\/span>/g,
    '<span class="doc-code__plain">$&</span>'
  )

function CodeBlock({
  code,
  file,
  maxHeight,
}: {
  code: string
  file: string
  maxHeight?: number
}) {
  const copy = useCopy(code)
  const html = React.useMemo(
    () => plainCommentEnd(highlight(code.replace(/\n$/, ""))),
    [code]
  )
  return (
    <div className="doc-code">
      <div className="doc-code__head">
        <span className="doc-code__file">
          <FileIcon />
          {file}
        </span>
        <button className="doc-btn-xs" onClick={copy}>
          <CopyIcon />
          Copy
        </button>
      </div>
      <pre className="doc-code__body" style={{ maxHeight }}>
        <code dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
    </div>
  )
}

const managers = {
  pnpm: "pnpm dlx",
  npm: "npx",
  yarn: "yarn dlx",
  bun: "bunx --bun",
} as const

function Install({
  name,
  framework,
  files,
}: {
  name: string
  framework: Framework
  files: SourceFile[]
}) {
  const port = ports[framework]
  const native = isNative(framework)
  const hasCommand = commandFor(framework, name) !== undefined
  const [tab, setTab] = React.useState<"cli" | "manual">(
    hasCommand ? "cli" : "manual"
  )
  const [pm, setPm] = React.useState<keyof typeof managers>("pnpm")
  // A native package line is the same for every package manager
  const command = commandFor(framework, name, managers[pm]) ?? ""
  const copy = useCopy(command)

  return (
    <>
      <div className="doc-tabs" role="tablist" aria-label="Installation method">
        {(["cli", "manual"] as const)
          // A Swift package can't be copied in by hand: its fonts load from the package's own bundle
          .filter((value) =>
            value === "manual" ? !(native && hasCommand) : hasCommand
          )
          .map((value) => (
            <button
              key={value}
              role="tab"
              aria-selected={tab === value}
              onClick={() => setTab(value)}
            >
              {value === "manual" ? "Manual" : native ? "Package" : "CLI"}
            </button>
          ))}
      </div>
      {tab === "cli" ? (
        <div className="doc-install">
          <div className="doc-install__head">
            {native ? (
              <span className="doc-install__label">
                {framework === "swiftui" ? "Package.swift" : "build.gradle.kts"}
              </span>
            ) : (
              <div
                className="doc-pm"
                role="tablist"
                aria-label="Package manager"
              >
                {(Object.keys(managers) as (keyof typeof managers)[]).map(
                  (value) => (
                    <button
                      key={value}
                      role="tab"
                      aria-selected={pm === value}
                      onClick={() => setPm(value)}
                    >
                      {value}
                    </button>
                  )
                )}
              </div>
            )}
            <button className="doc-btn-xs" onClick={copy}>
              <CopyIcon />
              Copy
            </button>
          </div>
          <pre className="doc-install__cmd">
            <code>{command}</code>
          </pre>
        </div>
      ) : (
        <div className="doc-manual">
          <p className="doc__p">
            1. Copy the {port ? "files" : "component"} into{" "}
            <code className="doc-token">
              {port ? port.dir(name) : `components/ui/${files[0].file}`}
            </code>
            {port?.manualNote && (
              <>
                <br />
                2. {port.manualNote}
              </>
            )}
          </p>
          {files.map((f) => (
            <CodeBlock
              key={f.file}
              code={f.code}
              file={f.file}
              maxHeight={360}
            />
          ))}
        </div>
      )}
    </>
  )
}

function Table({ head, rows }: { head?: string[]; rows: Run[][][] }) {
  return (
    <div className="doc-table-wrap">
      <table className="doc-table">
        {head && (
          <thead>
            <tr>
              {head.map((h) => (
                <th key={h}>{h}</th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((cell, j) => (
                <td
                  key={j}
                  className={cn(!head && j === 0 && "doc-table__keys")}
                >
                  <Inline runs={cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// A card with the item's live preview, its category and its first line; links to its page.
export function ItemCard({
  name,
  tag = true,
}: {
  name: string
  // Off where a heading above the cards already names the category.
  tag?: boolean
}) {
  const route = routeFor(name)
  const Demo = demoFor(name)?.clean
  const lead =
    docFor(name)?.looks.clean.lead ??
    registry.items.find((item) => item.name === name)?.description
  const copy = useCopy(commandFor(shownFor(useFramework(), name), name) ?? "")
  if (!route) return null
  return (
    <article className="doc-card">
      <div className="doc-card__stage">
        {Demo && (
          <div className="doc-card__preview" aria-hidden="true" inert>
            <Demo />
          </div>
        )}
        {tag && (
          <span className="doc-card__tag">{route.category ?? route.group}</span>
        )}
      </div>
      <div className="doc-card__footer">
        <Link href={route.path} className="doc-card__info">
          <h3 className="doc-card__title">{route.title}</h3>
          <p className="doc-card__desc">{lead?.replace(/\.$/, "")}</p>
        </Link>
        <button
          className="doc-icon-btn doc-icon-btn--card"
          aria-label="Copy to clipboard"
          onClick={copy}
        >
          <CopyIcon />
        </button>
      </div>
    </article>
  )
}

function Section({
  title,
  name,
  framework,
  files,
  blocks,
}: {
  title: string
  name: string
  framework: Framework
  files: SourceFile[]
  blocks: Block[]
}) {
  // A section with nothing for this framework, such as keyboard keys on iOS, doesn't show
  if (!blocks.some((block) => showsFor(block, framework))) return null
  return (
    <section className="doc__section">
      <h2 className="doc__h2">{title}</h2>
      {blocks.map((block, i) => {
        if (!showsFor(block, framework)) return null
        if ("list" in block)
          return (
            <ul key={i} className="doc__list">
              {block.list.map((runs, j) => (
                <li key={j}>
                  <Inline runs={runs} />
                </li>
              ))}
            </ul>
          )
        if ("p" in block)
          return (
            <p key={i} className="doc__p">
              <Inline runs={block.p} />
            </p>
          )
        if ("h3" in block)
          return (
            <h3 key={i} className="doc__h3">
              {block.h3}
            </h3>
          )
        if ("example" in block)
          return (
            <div key={i} className="doc__example">
              <h3 className="doc__h3">{block.example.title}</h3>
              <CodeBlock code={block.example.code} file={block.example.file} />
            </div>
          )
        if ("code" in block)
          return (
            <CodeBlock key={i} code={block.code.code} file={block.code.file} />
          )
        if ("props" in block)
          return (
            <Table key={i} head={block.props.head} rows={block.props.rows} />
          )
        if ("keys" in block) return <Table key={i} rows={block.keys} />
        if ("install" in block)
          return (
            <Install key={i} name={name} framework={framework} files={files} />
          )
        return (
          <div key={i} className="doc-cards">
            {block.related.filter(routeFor).map((r) => (
              <ItemCard key={r} name={r} />
            ))}
          </div>
        )
      })}
    </section>
  )
}

function ThemeRadios() {
  const { setTheme } = useTheme()
  const dark = useThemeClass().includes("dark")
  return (
    <div className="stage-radios" role="radiogroup" aria-label="Preview theme">
      {(
        [
          ["light", "Light", <SunIcon key="s" />],
          ["dark", "Dark", <MoonIcon key="m" />],
        ] as const
      ).map(([value, label, icon]) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={(value === "dark") === dark}
          aria-label={`${label} theme`}
          data-tip={label}
          className="stage-btn"
          onClick={() => setTheme(value)}
        >
          {icon}
        </button>
      ))}
    </div>
  )
}

const aiTools = [
  { id: "claude", label: "Claude", href: "https://claude.ai/new" },
  { id: "chatgpt", label: "ChatGPT / Codex", href: "https://chatgpt.com/" },
  { id: "cursor", label: "Cursor", href: "https://cursor.com/" },
  { id: "v0", label: "v0", href: "https://v0.dev/" },
]

function PreviewTools({
  title,
  command,
  source,
  preview,
  reset,
  native,
}: {
  title: string
  command: string
  source: string
  preview: boolean
  reset: () => void
  /** iOS and Android: snapshot images don't replay, and their sites have no MCP page */
  native: boolean
}) {
  const [open, setOpen] = React.useState<"view" | "prompt" | null>(null)
  const ref = React.useRef<HTMLDivElement>(null)
  const install = command ? ` Install it with:\n${command}\n` : "\n"
  const prompt = `Use the Stylebase ${title} component.${install}\nComponent source:\n${source}`
  const copyPrompt = useCopy(prompt)
  const copySource = useCopy(source)

  React.useEffect(() => {
    if (!open) return
    function close(event: Event) {
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return
        ref.current
          ?.querySelector<HTMLButtonElement>("[aria-expanded=true]")
          ?.focus()
      } else if (ref.current?.contains(event.target as Node)) return
      setOpen(null)
    }
    document.addEventListener("pointerdown", close)
    document.addEventListener("keydown", close)
    return () => {
      document.removeEventListener("pointerdown", close)
      document.removeEventListener("keydown", close)
    }
  }, [open])

  const tools = aiTools.map((tool) => (
    <a
      key={tool.id}
      className="doc-ai__tool"
      href={tool.href}
      target="_blank"
      rel="noreferrer"
      aria-label={`Copy prompt and open in ${tool.label}`}
      data-tip={tool.label}
      onClick={() => {
        void copyPrompt()
        setOpen(null)
      }}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <use href={`/tool-icons.svg#${tool.id}`} />
      </svg>
      <span className="doc-ai__tool-label">{tool.label}</span>
    </a>
  ))

  return (
    <div className="doc-bar__end" ref={ref}>
      {preview && (
        <div className="stage-controls">
          <div className="doc-view" data-open={open === "view" || undefined}>
            <button
              className="stage-btn doc-view__trigger"
              aria-label="View settings"
              aria-haspopup="true"
              aria-expanded={open === "view"}
              data-tip="View"
              onClick={() => setOpen(open === "view" ? null : "view")}
            >
              <ViewIcon />
            </button>
            <div className="doc-view__sets">
              <div className="doc-view__set">
                <span>Theme</span>
                <ThemeRadios />
              </div>
            </div>
          </div>
          {!native && (
            <>
              <span className="stage-sep" aria-hidden="true" />
              <button
                className="stage-btn"
                aria-label="Reset preview"
                data-tip="Reset preview"
                onClick={reset}
              >
                <ResetIcon />
              </button>
            </>
          )}
        </div>
      )}
      <div className="doc-ai">
        <div
          className="doc-ai__tools"
          role="group"
          aria-label="Copy prompt and open in an AI tool"
        >
          {tools}
          {!native && (
            <Link
              href="/docs/using-with-ai"
              className="doc-ai__tool doc-ai__mcp"
              data-tip="Connect the MCP server"
              aria-label="Connect the shadcn MCP server"
            >
              MCP
            </Link>
          )}
        </div>
        <div className="doc-ai__split">
          <button
            className="doc-copy-dark"
            title="Copy the source code"
            onClick={copySource}
          >
            <CopyIcon />
            Copy
          </button>
          <button
            className="doc-ai__more"
            aria-label="Copy a prompt for an AI tool"
            aria-haspopup="true"
            aria-expanded={open === "prompt"}
            onClick={() => setOpen(open === "prompt" ? null : "prompt")}
          >
            <CaretDownIcon />
          </button>
          {open === "prompt" && (
            <div className="doc-ai__menu" role="group" aria-label="AI tools">
              <span className="doc-ai__menu-label">
                Copy prompt and open in
              </span>
              {tools}
              {!native && (
                <Link
                  href="/docs/using-with-ai"
                  className="doc-ai__tool"
                  onClick={() => setOpen(null)}
                >
                  <span className="doc-ai__menu-mcp">MCP</span>Connect the MCP
                  server
                </Link>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

/**
 * A native component's states, as its snapshot tests render them on the simulator (iOS) or the JVM (Android), in the
 * page's light or dark theme, at the default or the largest text size
 */
export function NativeShots({
  shots,
  framework,
}: {
  shots: NativeShot[]
  framework: Framework
}) {
  const dark = useThemeClass().includes("dark")
  const [large, setLarge] = React.useState(false)
  const label = framework === "swiftui" ? "iOS" : "Android"
  return (
    <div className="native-shots">
      <div className="native-shots__bar">
        <p className="native-shots__note">
          {label} snapshot tests,{" "}
          {large ? "largest text size" : "default text size"}, actual size
        </p>
        <div className="doc-pm" role="tablist" aria-label="Text size">
          {(
            [
              [false, "Default text"],
              [true, "Largest text"],
            ] as const
          ).map(([value, text]) => (
            <button
              key={text}
              role="tab"
              aria-selected={large === value}
              onClick={() => setLarge(value)}
            >
              {text}
            </button>
          ))}
        </div>
      </div>
      <div className="native-shots__grid">
        {shots.map((shot) => (
          <figure key={shot.state} className="native-shots__item">
            <img
              src={
                shot.images[
                  `${dark ? "dark" : "light"}-${large ? "large" : "default"}`
                ]
              }
              alt={`${shot.state}, ${dark ? "dark" : "light"}`}
              loading="lazy"
            />
            <figcaption>{shot.state}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

/** A demo written in another framework, mounted into the React page */
export function ForeignDemo({ mount }: { mount: Mount }) {
  const ref = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => mount(ref.current!), [mount])
  return <div ref={ref} className="stage__foreign" />
}

export function ComponentPage({
  name,
  sources,
}: {
  name: string
  sources: Sources
}) {
  const doc = docFor(name)
  const route = routeFor(name)
  const page = doc.looks.clean
  const Demo = demoFor(name)?.clean
  const [tab, setTab] = React.useState<"preview" | "code">("preview")
  const [run, setRun] = React.useState(0)
  const framework = shownFor(useFramework(), name)
  const portFiles = usePortFiles(framework)
  const files = filesFor(framework, name, sources, portFiles)
  const loading = framework !== "react" && !portFiles
  const mount = portFiles?.demos[name]
  const shots = portFiles?.shots?.[name]
  const command = commandFor(framework, name)
  const copyCommand = useCopy(command ?? "")

  return (
    <article className="doc__article">
      <nav className="doc__crumbs" aria-label="Breadcrumb">
        <span>{route?.group}</span>
        <CrumbIcon />
        {route?.category && (
          <>
            <span>{route.category}</span>
            <CrumbIcon />
          </>
        )}
        <span aria-current="page">{doc.title}</span>
      </nav>
      <header className="doc__header">
        <div>
          <h1 className="doc__title">{doc.title}</h1>
          <p className="doc__lead">{page.lead}</p>
          {command && (
            <div className="doc__install">
              <div className="doc-command">
                <code>
                  {!isNative(framework) && (
                    <span className="doc-command__prompt">$ </span>
                  )}
                  {command}
                </code>
                <button
                  className="doc-icon-btn"
                  aria-label="Copy to clipboard"
                  onClick={copyCommand}
                >
                  <CopyIcon />
                </button>
              </div>
            </div>
          )}
          <FrameworkPicker
            has={(id) => shownFor(id, name) === id}
            item={name}
          />
        </div>
      </header>

      <section className="doc__section doc__section--preview">
        <div className="doc-bar">
          <div
            className="doc-seg"
            role="tablist"
            aria-label={`${doc.title} preview`}
          >
            {(
              [
                ["preview", "Preview", <PreviewIcon key="p" />],
                ["code", "Code", <CodeIcon key="c" />],
              ] as const
            ).map(([value, label, icon]) => (
              <button
                key={value}
                role="tab"
                aria-selected={tab === value}
                aria-label={label}
                onClick={() => setTab(value)}
              >
                {icon} <span className="doc-bar__tab-label">{label}</span>
              </button>
            ))}
          </div>
          <PreviewTools
            title={
              framework === "react"
                ? doc.title
                : `${doc.title} (${labelOf(framework)})`
            }
            command={command ?? ""}
            source={joined(files)}
            preview={tab === "preview"}
            reset={() => setRun(run + 1)}
            native={isNative(framework)}
          />
        </div>
        {tab === "preview" ? (
          <div
            className={cn(
              "stage",
              doc.section === "Blocks" && "stage--block",
              shots && "stage--native"
            )}
          >
            <div className="stage__look" key={`${framework}-${run}`}>
              {loading ? null : shots ? (
                <NativeShots shots={shots} framework={framework} />
              ) : mount ? (
                <ForeignDemo mount={mount} />
              ) : (
                Demo && <Demo />
              )}
            </div>
          </div>
        ) : (
          files.map((f) => (
            <CodeBlock key={f.file} code={f.code} file={f.file} />
          ))
        )}
      </section>

      {page.sections.map((section) => (
        <Section
          key={section.h2}
          title={section.h2}
          name={name}
          framework={framework}
          files={files}
          blocks={section.blocks}
        />
      ))}
    </article>
  )
}
