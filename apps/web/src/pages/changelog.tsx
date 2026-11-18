import { Link, Page, Prose } from "@/components/docs"
import { changelog } from "@/changelog"
import { routes } from "@/routes"

const formatDate = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  })

// A docs path shows as its sidebar title; overview pages as their group.
function title(path: string) {
  const route = routes.find((r) => r.path === path)
  if (!route) return path
  return route.title === "Overview" ? route.group : route.title
}

// Text in `backticks` becomes inline code. It may wrap, so a long command or URL fits on phones.
function Body({ text }: { text: string }) {
  return (
    <p>
      {text.split("`").map((part, index) =>
        index % 2 ? (
          <code
            key={index}
            className="[overflow-wrap:anywhere] !whitespace-normal"
          >
            {part}
          </code>
        ) : (
          part
        )
      )}
    </p>
  )
}

export default function ChangelogPage() {
  const days = [...new Set(changelog.map((entry) => entry.date))]

  return (
    <Page
      title="Changelog"
      description="New components and changes to Stylebase, newest first."
    >
      {days.map((date) => (
        <section
          key={date}
          className="grid gap-4 sm:grid-cols-[132px_minmax(0,1fr)] sm:gap-6"
        >
          <h2 className="text-muted sm:sticky sm:top-6 sm:self-start sm:pt-px">
            <time dateTime={date}>{formatDate(date)}</time>
          </h2>
          <div className="flex flex-col gap-8">
            {changelog
              .filter((entry) => entry.date === date)
              .map((entry) => (
                <article key={entry.title} className="flex flex-col gap-2">
                  <h3 className="text-base font-semibold tracking-tight">
                    {entry.title}
                  </h3>
                  <Prose>
                    <Body text={entry.body} />
                  </Prose>
                  {entry.items && (
                    <ul className="mt-1 flex flex-wrap gap-1.5">
                      {entry.items.map((path) => (
                        <li key={path}>
                          <Link
                            href={path}
                            className="inline-flex h-6 items-center rounded-md bg-subtle px-2 text-xs text-muted shadow-[inset_0_0_0_0.5px_var(--sui-border)] transition-colors hover:text-main"
                          >
                            {title(path)}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
          </div>
        </section>
      ))}
    </Page>
  )
}
