import { Page, TokenList, TokenRow, useThemeClass } from "@/components/docs"

// The scale comes from --sui-radius; the sm and xl steps are multiples of it.
const radii = [
  ["Radius sm", "rounded-sm · --sui-radius × 0.6", "--radius-sm", 0.6],
  ["Radius", "rounded-lg · --sui-radius", "--sui-radius", 1],
  ["Radius xl", "rounded-xl · --sui-radius × 1.4", "--radius-xl", 1.4],
] as const

export default function RadiusPage() {
  useThemeClass()
  const base = parseFloat(
    getComputedStyle(document.documentElement).getPropertyValue("--sui-radius")
  )

  return (
    <Page title="Radius">
      <TokenList>
        {radii.map(([name, token, variable, scale]) => (
          <TokenRow
            key={variable}
            preview={
              <span
                className="size-7 translate-x-1.5 translate-y-1.5 border-t-2 border-l-2 border-black/[0.22] dark:border-white/[0.26]"
                style={{ borderTopLeftRadius: `var(${variable})` }}
              />
            }
            name={name}
            token={token}
            value={`${Math.round(base * scale * 10) / 10}px`}
          />
        ))}
      </TokenList>
    </Page>
  )
}
