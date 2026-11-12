import { Page, TokenList, TokenRow } from "@/components/docs"

const fonts = [
  ["Font", "--sui-font", "font-sans", "Main font, Inter. Set with the style."],
  [
    "Font mono",
    "--sui-font-mono",
    "font-mono",
    "Geist Mono, for code, keys and IDs. Set with the style.",
  ],
  [
    "Font Jakarta",
    "--sui-font-jakarta",
    "font-jakarta",
    "From the fonts item.",
  ],
  ["Font Pixel", "--sui-font-pixel", "font-pixel", "From the fonts item."],
] as const

export default function TypographyPage() {
  return (
    <Page title="Typography">
      <TokenList>
        {fonts.map(([name, token, className]) => (
          <TokenRow
            key={token}
            preview={
              <span
                className={`text-[22px] leading-[18.571px] ${className === "font-pixel" ? "font-normal" : "font-medium"} ${className}`}
              >
                {className === "font-mono" ? "0x" : "Ag"}
              </span>
            }
            name={name}
            token={token}
          />
        ))}
      </TokenList>
    </Page>
  )
}
