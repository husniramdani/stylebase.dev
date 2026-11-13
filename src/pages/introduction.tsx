import { Link, Page, Prose, Section } from "@/components/docs"
import { routes } from "@/routes"

const nextSteps = [
  [
    "/docs/installation",
    "Installation",
    "Add the style and your first component.",
  ],
  ["/docs/theming", "Theming", "Change colors, radius and fonts in one place."],
  [
    "/docs/using-with-ai",
    "Using with AI",
    "Let your coding agent find and use the components.",
  ],
] as const

export default function IntroductionPage() {
  // One row per sidebar section, or per category where a section has them.
  const rows: [string, typeof routes][] = []
  for (const route of routes) {
    if (route.group === "Docs" || route.title === "Overview") continue
    const label = route.category
      ? `${route.group} · ${route.category}`
      : route.group
    const row = rows.find(([name]) => name === label)
    if (row) row[1].push(route)
    else rows.push([label, [route]])
  }

  return (
    <Page
      title="Introduction"
      description="What Stylebase is, what's in it, and how to read these docs."
    >
      <Section title="What Stylebase is">
        <Prose>
          <p>
            Stylebase is a design system shipped as a shadcn/ui registry.
            Components are built on Base UI, so focus handling, keyboard support
            and ARIA come from a tested headless library, and the styling is
            plain Tailwind on top.
          </p>
          <p>
            The shadcn CLI copies each component into your project as a source
            file. There is no package to upgrade and nothing hidden: read the
            file, change it, and it stays yours.
          </p>
        </Prose>
      </Section>

      <Section title="What's inside">
        <Prose>
          <p>
            One <strong>style</strong> item sets the foundations: colors, Inter,
            radius and shadows. Every component reads those tokens, so they fit
            together in any project that installed the style first.
          </p>
        </Prose>
        <div className="overflow-hidden rounded-xl bg-surface shadow-card">
          <table className="w-full text-left">
            <thead className="bg-subtle">
              <tr>
                <th className="w-56 px-4 py-2.5 font-medium">Group</th>
                <th className="px-4 py-2.5 font-medium">Pages</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, members]) => (
                <tr key={label} className="border-t align-top">
                  <td className="px-4 py-3 font-medium">{label}</td>
                  <td className="px-4 py-3 leading-relaxed text-muted">
                    {members.map((route, index) => (
                      <span key={route.path}>
                        {index > 0 && ", "}
                        <Link
                          href={route.path}
                          className="transition-colors hover:text-ink hover:underline"
                        >
                          {route.title}
                        </Link>
                      </span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Reading a component page">
        <Prose>
          <ul>
            <li>
              <strong>Install command.</strong> The command under the title adds
              that one item, with its dependencies.
            </li>
            <li>
              <strong>Examples.</strong> Each card is the real component, not a
              picture. Click, type and tab through it.
            </li>
            <li>
              <strong>Light and dark.</strong> Switch the theme at the top right
              to check both.
            </li>
          </ul>
        </Prose>
      </Section>

      <Section title="Next steps">
        <div className="grid gap-3 sm:grid-cols-3">
          {nextSteps.map(([href, label, text]) => (
            <Link
              key={href}
              href={href}
              className="flex flex-col gap-1 rounded-xl bg-surface p-4 shadow-card transition-shadow hover:shadow-card-hover"
            >
              <span className="font-medium">{label}</span>
              <span className="text-muted">{text}</span>
            </Link>
          ))}
        </div>
      </Section>
    </Page>
  )
}
