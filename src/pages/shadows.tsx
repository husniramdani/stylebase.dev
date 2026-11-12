import {
  formatValue,
  Page,
  TokenList,
  TokenRow,
  useThemeClass,
} from "@/components/docs"

const shadows = [
  ["Shadow card", "shadow-card"],
  ["Shadow card hover", "shadow-card-hover"],
  ["Shadow card focus", "shadow-card-focus"],
  ["Shadow popover", "shadow-popover"],
] as const

export default function ShadowsPage() {
  useThemeClass()
  const style = getComputedStyle(document.documentElement)

  return (
    <Page title="Shadows">
      <TokenList>
        {shadows.map(([name, token]) => (
          <TokenRow
            key={token}
            preview={
              <span
                className="h-6 w-[30px] rounded-[7px] bg-surface"
                style={{ boxShadow: `var(--sui-${token})` }}
              />
            }
            name={name}
            token={`--sui-${token}`}
            value={formatValue(style.getPropertyValue(`--sui-${token}`))}
          />
        ))}
      </TokenList>
    </Page>
  )
}
