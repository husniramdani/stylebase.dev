import { ItemCard } from "@/components/component-page"
import { Page } from "@/components/docs"
import { routes } from "@/routes"

const slug = (text: string) => text.toLowerCase().replace(/[^a-z]+/g, "-")

// Every item of one sidebar section as cards, under its categories.
function Overview({
  group,
  noun,
}: {
  group: "Components" | "Illustrations"
  noun: string
}) {
  const items = routes.filter((r) => r.group === group && r.category)
  const categories = [...new Set(items.map((r) => r.category))]

  return (
    <Page
      title={group}
      description={`${items.length} ${noun} in ${categories.length} categories. Each card is the live ${noun.replace(/s$/, "")}; open it for examples, props and the source.`}
    >
      <nav aria-label="Categories" className="-mt-4 flex flex-wrap gap-1.5">
        {categories.map((category) => (
          <a
            key={category}
            href={`#${slug(category!)}`}
            className="rounded-full bg-subtle px-2.5 py-1 text-muted shadow-[inset_0_0_0_0.5px_var(--sui-border)] transition-colors hover:text-main"
          >
            {category}
          </a>
        ))}
      </nav>
      {categories.map((category) => {
        const members = items.filter((r) => r.category === category)
        return (
          <section
            key={category}
            id={slug(category!)}
            className="flex scroll-mt-6 flex-col gap-1"
          >
            <h2 className="flex items-baseline gap-2 text-base font-semibold">
              {category}
              <span className="text-xs font-normal text-muted tabular-nums">
                {members.length}
              </span>
            </h2>
            <div className="doc-cards">
              {members.map((r) => (
                <ItemCard
                  key={r.path}
                  name={r.path.split("/").pop()!}
                  tag={false}
                />
              ))}
            </div>
          </section>
        )
      })}
    </Page>
  )
}

export function ComponentsOverviewPage() {
  return <Overview group="Components" noun="components" />
}

export function IllustrationsOverviewPage() {
  return <Overview group="Illustrations" noun="illustrations" />
}
