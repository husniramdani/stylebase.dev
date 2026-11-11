import { CodeBlock, Link, Page } from "@/components/docs"
import { routes } from "@/routes"

const steps = [
  {
    title: "Start a project",
    description: "Sets up Base UI, Inter, colors, radius and shadows.",
    command: "pnpm dlx shadcn@latest init https://stylebase.dev/r/style.json",
  },
  {
    title: "Add the registry",
    description: (
      <>
        Run once per project. Keep <code className="font-mono">{"{name}"}</code>{" "}
        as written: the CLI fills it in with each item's name.
      </>
    ),
    command:
      "pnpm dlx shadcn@latest registry add @spindyzel=https://stylebase.dev/r/{name}.json",
  },
  {
    title: "Add components",
    description: "Install any item by name.",
    command: "pnpm dlx shadcn@latest add @spindyzel/button",
  },
]

export default function HomePage() {
  const components = routes.filter((route) => route.group === "Components")

  return (
    <Page
      title="Spindyzel Design System"
      description="A shadcn/ui registry on Base UI. Install the style once, then add the components you need."
    >
      <section className="flex flex-col gap-4">
        <h2 className="text-sm font-medium">Setup</h2>
        <ol className="flex flex-col gap-5">
          {steps.map((step, index) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium tabular-nums">
                {index + 1}
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <div className="flex flex-col gap-0.5">
                  <h3 className="leading-6 font-medium">{step.title}</h3>
                  <p className="text-muted-foreground">{step.description}</p>
                </div>
                <CodeBlock>{step.command}</CodeBlock>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium">Components</h2>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {components.map((route) => (
            <Link
              key={route.path}
              href={route.path}
              className="rounded-xl bg-card px-4 py-3 font-medium shadow-card transition-shadow hover:shadow-card-hover"
            >
              {route.title}
            </Link>
          ))}
        </div>
      </section>
    </Page>
  )
}
