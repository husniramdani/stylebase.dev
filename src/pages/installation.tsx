import { CodeBlock, Page, Prose, Section } from "@/components/docs"
import { FrameworkPicker } from "@/components/framework-picker"
import { ports, useFramework } from "@/frameworks"

const steps = [
  {
    title: "Start a project",
    description:
      "Creates components.json and writes the Stylebase tokens into your CSS: Base UI, Inter, Geist Mono, colors, radius and shadows.",
    command: "pnpm dlx shadcn@latest init https://stylebase.dev/r/style.json",
  },
  {
    title: "Add the registry",
    description: (
      <>
        Run once per project. Keep <code>{"{name}"}</code> as written: the CLI
        fills it in with each item's name.
      </>
    ),
    command:
      "pnpm dlx shadcn@latest registry add @stylebase=https://stylebase.dev/r/{name}.json",
  },
  {
    title: "Add components",
    description:
      "Install any item by name. Several names in one command work too.",
    command: "pnpm dlx shadcn@latest add @stylebase/button @stylebase/text-field",
  },
]

// Vue: shadcn-vue has no `registry add`, so step 2 is one line in components.json
const vueSteps = [
  {
    title: "Add the registry",
    description: (
      <>
        Add <code>@stylebase</code> under <code>registries</code> in your{" "}
        <code>components.json</code>. Run <code>shadcn-vue init</code> first if
        you don't have one. Keep <code>{"{name}"}</code> as written: the CLI
        fills it in with each item's name.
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
]

export default function InstallationPage() {
  const vue = useFramework() === "vue"
  const shown = vue ? vueSteps : steps
  const cli = vue ? "shadcn-vue" : "shadcn"
  return (
    <Page
      title="Installation"
      description={`Three steps take a ${vue ? "Vue" : "React"} and Tailwind v4 project to its first Stylebase component.`}
    >
      <FrameworkPicker has={(id) => id === "react" || Boolean(ports[id])} />
      <Section title="Before you start">
        <Prose>
          {vue ? (
            <p>
              You need a Vue 3.5 project with Tailwind CSS v4 and an{" "}
              <code>@/</code> import alias, such as a Vite or Nuxt app. If you
              don't have one yet, <code>shadcn-vue init</code> can create it
              for you.
            </p>
          ) : (
            <p>
              You need a React project with Tailwind CSS v4 and an{" "}
              <code>@/</code> import alias, such as a Vite, Next.js, React
              Router or TanStack Start app. If you don't have one yet,{" "}
              <code>shadcn init</code> can create it for you.
            </p>
          )}
        </Prose>
      </Section>

      <Section title="Steps">
        <ol className="flex flex-col gap-5">
          {shown.map((step, index) => (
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
          <p>
            Components land in <code>components/ui/</code>
            {vue ? ", one folder each" : ""}. Import them like any other file
            in your project:
          </p>
        </Prose>
        <CodeBlock>{`import { Button } from "@/components/ui/button"`}</CodeBlock>
      </Section>

      <Section title="Optional fonts">
        <Prose>
          <p>
            Inter and Geist Mono come with the style. The <strong>fonts</strong>{" "}
            item adds Plus Jakarta Sans as <code>font-jakarta</code> and Geist
            Pixel as <code>font-pixel</code>.
          </p>
        </Prose>
        <CodeBlock>{`pnpm dlx ${cli}@latest add @stylebase/fonts`}</CodeBlock>
      </Section>

      <Section title="Other package managers">
        <Prose>
          <p>
            Every command works with npm, yarn and bun too. Swap{" "}
            <code>pnpm dlx</code> for <code>npx</code>, <code>yarn dlx</code> or{" "}
            <code>bunx --bun</code>.
          </p>
        </Prose>
      </Section>

      <Section title="If something goes wrong">
        <Prose>
          <ul>
            <li>
              <strong>Unknown registry @stylebase.</strong> The registry step
              didn't run in this project. Check that <code>components.json</code> has a{" "}
              <code>registries</code> entry for <code>@stylebase</code>.
            </li>
            <li>
              <strong>Components look unstyled.</strong> The style didn't reach
              your CSS. Run the {vue ? "style" : "first"} step again, or check that your main CSS file is
              the one named in <code>components.json</code>.
            </li>
            <li>
              <strong>Files would be overwritten.</strong> The CLI asks before
              replacing a file you already have. Answer no to keep your version.
            </li>
          </ul>
        </Prose>
      </Section>
    </Page>
  )
}
