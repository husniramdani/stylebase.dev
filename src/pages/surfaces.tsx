import { Example, Page } from "@/components/docs"

const radii = [
  ["rounded-sm", "Chips, tags, keys"],
  ["rounded-lg", "Controls, 7px"],
  ["rounded-xl", "Cards, menus, dialogs"],
] as const

const shadows = [
  ["shadow-card", "Cards and fields at rest"],
  ["shadow-card-hover", "Fields on hover"],
  ["shadow-card-focus", "Fields with focus"],
  ["shadow-popover", "Menus and popovers"],
] as const

export default function SurfacesPage() {
  return (
    <Page
      title="Radius and shadows"
      description="Edges are hairline shadows, not borders, so they stay crisp on any background."
    >
      <Example title="Radius">
        {radii.map(([className, label]) => (
          <div key={className} className="flex flex-col items-center gap-2">
            <div className={`size-16 bg-muted shadow-card ${className}`} />
            <code className="font-mono text-[11px]">{className}</code>
            <span className="text-xs text-muted-foreground">{label}</span>
          </div>
        ))}
      </Example>
      <Example title="Shadows" className="grid gap-4 sm:grid-cols-2">
        {shadows.map(([className, label]) => (
          <div
            key={className}
            className={`flex flex-col gap-1 rounded-xl bg-card p-4 ${className}`}
          >
            <code className="font-mono text-xs">{className}</code>
            <span className="text-muted-foreground">{label}</span>
          </div>
        ))}
      </Example>
    </Page>
  )
}
