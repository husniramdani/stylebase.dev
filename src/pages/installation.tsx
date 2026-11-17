import { CodeBlock, Page, Prose, Section } from "@/components/docs"
import { FrameworkPicker } from "@/components/framework-picker"
import { isNative, ports, useFramework, type Framework } from "@/frameworks"

type Step = { title: string; description: React.ReactNode; command: string }

/** What the page says for one framework */
type Guide = {
  description: string
  before: React.ReactNode
  steps: Step[]
  /** Where components land and how to import one */
  use: React.ReactNode
  importLine: string
  /** Shown under the import line */
  importNote?: React.ReactNode
  /** The command that adds the optional fonts; native ports have none yet */
  fontsCommand?: string
  /** The entries of "If something goes wrong" */
  problems: React.ReactNode[]
}

/** The problems every shadcn-style CLI shares; styleStep names the step that writes the style */
const cliProblems = (first: React.ReactNode, styleStep: string) => [
  first,
  <>
    <strong>Components look unstyled.</strong> The style didn't reach your CSS.
    Run the {styleStep} step again, or check that your main CSS file is the one
    named in <code>components.json</code>.
  </>,
  <>
    <strong>Files would be overwritten.</strong> The CLI asks before replacing a
    file you already have. Answer no to keep your version.
  </>,
]

const unknownRegistry = (
  <>
    <strong>Unknown registry @stylebase.</strong> The registry step didn't run
    in this project. Check that <code>components.json</code> has a{" "}
    <code>registries</code> entry for <code>@stylebase</code>.
  </>
)

const guides: Record<Framework, Guide> = {
  react: {
    description:
      "Three steps take a React and Tailwind v4 project to its first Stylebase component.",
    before: (
      <>
        You need a React project with Tailwind CSS v4 and an <code>@/</code>{" "}
        import alias, such as a Vite, Next.js, React Router or TanStack Start
        app. If you don't have one yet, <code>shadcn init</code> can create it
        for you.
      </>
    ),
    steps: [
      {
        title: "Start a project",
        description:
          "Creates components.json and writes the Stylebase tokens into your CSS: Base UI, Inter, Geist Mono, colors, radius and shadows.",
        command:
          "pnpm dlx shadcn@latest init https://stylebase.dev/r/style.json",
      },
      {
        title: "Add the registry",
        description: (
          <>
            Run once per project. Keep <code>{"{name}"}</code> as written: the
            CLI fills it in with each item's name.
          </>
        ),
        command:
          "pnpm dlx shadcn@latest registry add @stylebase=https://stylebase.dev/r/{name}.json",
      },
      {
        title: "Add components",
        description:
          "Install any item by name. Several names in one command work too.",
        command:
          "pnpm dlx shadcn@latest add @stylebase/button @stylebase/text-field",
      },
    ],
    use: (
      <>
        Components land in <code>components/ui/</code>. Import them like any
        other file in your project:
      </>
    ),
    importLine: `import { Button } from "@/components/ui/button"`,
    fontsCommand: "pnpm dlx shadcn@latest add @stylebase/fonts",
    problems: cliProblems(unknownRegistry, "first"),
  },
  vue: {
    description:
      "Three steps take a Vue and Tailwind v4 project to its first Stylebase component.",
    before: (
      <>
        You need a Vue 3.5 project with Tailwind CSS v4 and an <code>@/</code>{" "}
        import alias, such as a Vite or Nuxt app. If you don't have one yet,{" "}
        <code>shadcn-vue init</code> can create it for you.
      </>
    ),
    // shadcn-vue has no `registry add`, so step 1 is one line in components.json
    steps: [
      {
        title: "Add the registry",
        description: (
          <>
            Add <code>@stylebase</code> under <code>registries</code> in your{" "}
            <code>components.json</code>. Run <code>shadcn-vue init</code> first
            if you don't have one. Keep <code>{"{name}"}</code> as written: the
            CLI fills it in with each item's name.
          </>
        ),
        command: `"registries": { "@stylebase": "https://stylebase.dev/r/vue/{name}.json" }`,
      },
      {
        title: "Add the style",
        description:
          "Writes the Stylebase tokens into your CSS: Inter, Geist Mono, colors, radius and shadows.",
        command: "pnpm dlx shadcn-vue@latest add @stylebase/style",
      },
      {
        title: "Add components",
        description:
          "Install any item by name. Several names in one command work too.",
        command:
          "pnpm dlx shadcn-vue@latest add @stylebase/button @stylebase/badge",
      },
    ],
    use: (
      <>
        Components land in <code>components/ui/</code>, one folder each. Import
        them like any other file in your project:
      </>
    ),
    importLine: `import { Button } from "@/components/ui/button"`,
    fontsCommand: "pnpm dlx shadcn-vue@latest add @stylebase/fonts",
    problems: cliProblems(unknownRegistry, "style"),
  },
  svelte: {
    description:
      "Three steps take a Svelte 5 and Tailwind v4 project to its first Stylebase component.",
    before: (
      <>
        You need a Svelte 5 project with Tailwind CSS v4, such as a SvelteKit
        app. If you don't have one yet, <code>npx sv create</code> makes one:
        pick the <strong>tailwindcss</strong> add-on.
      </>
    ),
    // shadcn-svelte has no registry namespaces, so every item is added by its URL
    steps: [
      {
        title: "Start a project",
        description:
          "Creates components.json and sets up Tailwind for shadcn-svelte. The default import aliases are right.",
        command: "pnpm dlx shadcn-svelte@latest init",
      },
      {
        title: "Add the style",
        description:
          "Writes the Stylebase tokens into your CSS: Inter, Geist Mono, colors, radius and shadows.",
        command:
          "pnpm dlx shadcn-svelte@latest add https://stylebase.dev/r/svelte/style.json",
      },
      {
        title: "Add components",
        description:
          "Install any item by its URL. Several URLs in one command work too.",
        command:
          "pnpm dlx shadcn-svelte@latest add https://stylebase.dev/r/svelte/button.json",
      },
    ],
    use: (
      <>
        Components land in <code>src/lib/components/ui/</code>, one folder each.
        Import them like any other file in your project:
      </>
    ),
    importLine: `import { Button } from "$lib/components/ui/button/index.js"`,
    importNote: (
      <>
        SvelteKit 3 replaces <code>$lib</code> with <code>#lib</code>, and{" "}
        <code>shadcn-svelte init</code> sets that up for you. There, write{" "}
        <code>#lib/components/ui/button/index.js</code> wherever these docs
        write <code>$lib/…</code>.
      </>
    ),
    fontsCommand:
      "pnpm dlx shadcn-svelte@latest add https://stylebase.dev/r/svelte/fonts.json",
    problems: cliProblems(
      <>
        <strong>Cannot find module $lib/….</strong> The project is on SvelteKit
        3, which has no <code>$lib</code>. Change the import to{" "}
        <code>#lib/…</code>.
      </>,
      "style"
    ),
  },
  swiftui: {
    description:
      "Two steps take an iOS app to its first Stylebase component. Stylebase is a Swift package; Inter comes with it.",
    before: (
      <>
        You need Xcode 16 or later and an app that targets iOS 17 or macOS 14.
        Stylebase uses SwiftUI only, with no other dependencies. Only Button,
        Text Field and Switch are ported so far.
      </>
    ),
    steps: [
      {
        title: "Add the package",
        description: (
          <>
            In Xcode, choose <strong>File → Add Package Dependencies</strong>,
            paste this URL and pick the <code>main</code> branch. There are no
            version tags yet.
          </>
        ),
        command: "https://github.com/husniramdani/design-system",
      },
      {
        title: "Add the library to your app",
        description: (
          <>
            Tick <strong>Stylebase</strong> for your app target. In a{" "}
            <code>Package.swift</code>, add the package and this product to the
            target instead.
          </>
        ),
        command: `.product(name: "Stylebase", package: "design-system")`,
      },
    ],
    use: (
      <>
        Import the module. Components follow the system light or dark mode and
        Dynamic Type, and <code>.stylebaseTheme(_:)</code> changes colors,
        radius or shadows for a whole view tree:
      </>
    ),
    importLine: `import Stylebase

Button("Save") { save() }
  .buttonStyle(.stylebase(.primary))`,
    problems: [
      <>
        <strong>No such module Stylebase.</strong> The package was added but not
        linked. Tick Stylebase under your target's{" "}
        <strong>Frameworks, Libraries, and Embedded Content</strong>.
      </>,
      <>
        <strong>Text shows in San Francisco.</strong> Inter registers the first
        time a component draws. Use the components, or the{" "}
        <code>.sbText(_:)</code> modifier, rather than <code>Font.custom</code>.
      </>,
    ],
  },
  compose: {
    description:
      "Two steps take an Android app to its first Stylebase component. There's no Maven release yet, so you copy the sources into a module of your own.",
    before: (
      <>
        You need an Android project with Jetpack Compose and minSdk 24 or later.
        Stylebase uses Compose foundation and ui only, not Material. Only
        Button, Text Field and Switch are ported so far.
      </>
    ),
    steps: [
      {
        title: "Create a stylebase module",
        description: (
          <>
            Add an Android library module named <code>stylebase</code> with the
            Compose compiler plugin and namespace <code>dev.stylebase</code>, so
            the copied files find their fonts. Its <code>build.gradle.kts</code>{" "}
            needs these dependencies:
          </>
        ),
        command: `implementation(platform("androidx.compose:compose-bom:2026.09.00"))
implementation("androidx.compose.foundation:foundation")
implementation("androidx.compose.ui:ui")`,
      },
      {
        title: "Copy the sources",
        description: (
          <>
            Copy <code>Theme.kt</code>, <code>Text.kt</code>,{" "}
            <code>Icons.kt</code>, the <code>generated</code> folder and the
            components you want into <code>src/main/kotlin/dev/stylebase/</code>
            , and the Inter files into <code>src/main/res/font/</code>. Each
            component page lists its files under Manual.
          </>
        ),
        command:
          "https://github.com/husniramdani/design-system/tree/main/native/android/stylebase/src/main",
      },
    ],
    use: (
      <>
        Depend on the module from your app, wrap your screens in{" "}
        <code>StylebaseTheme</code> once, and use the components inside it. The
        theme follows the system light or dark mode:
      </>
    ),
    importLine: `import dev.stylebase.Button
import dev.stylebase.StylebaseTheme

StylebaseTheme {
  Button(onClick = { save() }, label = "Save")
}`,
    problems: [
      <>
        <strong>Unresolved reference: R.</strong> The module's namespace isn't{" "}
        <code>dev.stylebase</code>. Change it, or import your module's{" "}
        <code>R</code> in <code>Theme.kt</code>.
      </>,
      <>
        <strong>Components stay light in dark mode.</strong> They're drawn
        outside <code>StylebaseTheme</code>, so they get its light defaults.
        Wrap the screen, or the preview, in it.
      </>,
    ],
  },
}

export default function InstallationPage() {
  const has = (id: Framework) => id === "react" || Boolean(ports[id])
  const framework = useFramework()
  const guide = guides[has(framework) ? framework : "react"]
  return (
    <Page title="Installation" description={guide.description}>
      <FrameworkPicker has={has} />
      <Section title="Before you start">
        <Prose>
          <p>{guide.before}</p>
        </Prose>
      </Section>

      <Section title="Steps">
        <ol className="flex flex-col gap-5">
          {guide.steps.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-subtle text-xs font-medium tabular-nums">
                {index + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-col gap-0.5">
                  <h3 className="leading-6 font-medium">{step.title}</h3>
                  <Prose>
                    <p>{step.description}</p>
                  </Prose>
                </div>
                <CodeBlock>{step.command}</CodeBlock>
              </div>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Use a component">
        <Prose>
          <p>{guide.use}</p>
        </Prose>
        <CodeBlock>{guide.importLine}</CodeBlock>
        {guide.importNote && (
          <Prose>
            <p>{guide.importNote}</p>
          </Prose>
        )}
      </Section>

      {guide.fontsCommand && (
        <Section title="Optional fonts">
          <Prose>
            <p>
              Inter and Geist Mono come with the style. The{" "}
              <strong>fonts</strong> item adds Plus Jakarta Sans as{" "}
              <code>font-jakarta</code> and Geist Pixel as{" "}
              <code>font-pixel</code>.
            </p>
          </Prose>
          <CodeBlock>{guide.fontsCommand}</CodeBlock>
        </Section>
      )}

      {!isNative(framework) && (
        <Section title="Other package managers">
          <Prose>
            <p>
              Every command works with npm, yarn and bun too. Swap{" "}
              <code>pnpm dlx</code> for <code>npx</code>, <code>yarn dlx</code>{" "}
              or <code>bunx --bun</code>.
            </p>
          </Prose>
        </Section>
      )}

      <Section title="If something goes wrong">
        <Prose>
          <ul>
            {guide.problems.map((problem, index) => (
              <li key={index}>{problem}</li>
            ))}
          </ul>
        </Prose>
      </Section>
    </Page>
  )
}
