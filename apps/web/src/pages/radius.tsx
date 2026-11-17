import {
  Page,
  TokenList,
  TokenRow,
  formatValue,
  useThemeClass,
} from "@/components/docs"

// Name, token, and the Tailwind radius it drives.
const radii = [
  ["Radius sm", "--sui-radius-sm", "--radius-sm"],
  ["Radius", "--sui-radius", "--radius-lg"],
  ["Radius lg", "--sui-radius-lg", "--radius-xl"],
] as const

export default function RadiusPage() {
  useThemeClass()
  const style = getComputedStyle(document.documentElement)

  return (
    <Page title="Radius">
      <TokenList>
        {radii.map(([name, token, variable]) => (
          <TokenRow
            key={token}
            preview={
              <span
                className="size-7 translate-x-1.5 translate-y-1.5 border-t-2 border-l-2 border-black/[0.22] dark:border-white/[0.26]"
                style={{ borderTopLeftRadius: `var(${variable})` }}
              />
            }
            name={name}
            token={token}
            value={formatValue(style.getPropertyValue(token))}
          />
        ))}
      </TokenList>
    </Page>
  )
}
