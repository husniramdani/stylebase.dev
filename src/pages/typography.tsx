import { Example, Page } from "@/components/docs"

const fonts = [
  ["Inter", "font-sans", "Main font for body text and headings."],
  ["Plus Jakarta Sans", "font-jakarta", "From the fonts item."],
  ["Geist Pixel", "font-pixel", "From the fonts item."],
  ["System mono", "font-mono", "Code, keys and IDs."],
] as const

const scale = [
  ["text-xl font-semibold", "Page title"],
  ["text-sm font-medium", "Section heading"],
  ["text-[13px]", "Body and controls, 13px"],
  ["text-xs text-muted-foreground", "Hints and descriptions, 12px"],
] as const

export default function TypographyPage() {
  return (
    <Page
      title="Typography"
      description="Inter is the main font. The fonts item adds Plus Jakarta Sans and Geist Pixel; font-mono uses the system code font."
    >
      <Example title="Families" className="grid gap-4 sm:grid-cols-2">
        {fonts.map(([label, className, note]) => (
          <div
            key={className}
            className={`flex flex-col gap-1 rounded-lg p-1 ${className}`}
          >
            <span className="text-2xl">Spindyzel</span>
            <span className="text-muted-foreground">
              {label} · {className}
            </span>
            <span>0123456789 — The quick brown fox.</span>
            <span className="font-sans text-xs text-muted-foreground">
              {note}
            </span>
          </div>
        ))}
      </Example>
      <Example title="Scale" className="flex-col items-start gap-4">
        {scale.map(([className, label]) => (
          <div key={className} className="flex flex-col gap-0.5">
            <span className={className}>{label}</span>
            <code className="font-mono text-[11px] text-muted-foreground">
              {className}
            </code>
          </div>
        ))}
      </Example>
    </Page>
  )
}
