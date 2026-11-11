import { CodeBlock, Link, Page, Prose, Section } from "@/components/docs"

// The --sui-* tokens. Each one drives the Tailwind class with the same name.
const tokens = [
  [
    "Type and shape",
    [
      ["--sui-font", "Body and heading font (font-sans)"],
      [
        "--sui-font-jakarta, --sui-font-pixel",
        "Optional fonts from the fonts item",
      ],
      [
        "--sui-radius",
        "Control corners; the other rounded-* sizes scale from it",
      ],
    ],
  ],
  [
    "Surfaces",
    [
      ["--sui-background", "Page background"],
      ["--sui-card", "Cards, fields and raised chips"],
      ["--sui-popover", "Menus, selects and other floating layers"],
      ["--sui-muted", "Subtle fills: hover rows, code, read-only fields"],
      ["--sui-sidebar", "App sidebar background"],
      ["--sui-sidebar-accent", "Active item in the sidebar"],
    ],
  ],
  [
    "Text",
    [
      ["--sui-foreground", "Main text, labels and titles"],
      ["--sui-muted-foreground", "Hints, descriptions and metadata"],
      ["--sui-placeholder", "Placeholder text in fields"],
    ],
  ],
  [
    "Lines",
    [
      ["--sui-border", "Hairline dividers and edges"],
      ["--sui-border-strong", "Control outlines, such as an empty checkbox"],
    ],
  ],
  [
    "Actions",
    [
      ["--sui-primary", "Primary buttons and checked controls"],
      ["--sui-primary-foreground", "Text and icons on primary"],
      ["--sui-ring", "Keyboard focus ring"],
    ],
  ],
  [
    "Status",
    [
      ["--sui-destructive", "Errors and destructive actions"],
      ["--sui-warning", "Warnings"],
      ["--sui-success", "Success"],
      ["--sui-info", "Neutral notices"],
      [
        "--sui-*-soft",
        "Tinted fill behind each status color, such as --sui-success-soft",
      ],
    ],
  ],
  ["Charts", [["--sui-chart-1 … 5", "Data series colors"]]],
  [
    "Shadows",
    [
      ["--sui-shadow-card", "Edge of cards and fields at rest"],
      ["--sui-shadow-card-hover", "Fields on hover"],
      ["--sui-shadow-card-focus", "Fields with focus"],
      ["--sui-shadow-popover", "Floating layers"],
    ],
  ],
] as const

const example = `:root {
  --sui-primary: #3b5bdb;
  --sui-ring: rgba(59, 91, 219, 0.6);
  --sui-radius: 10px;
}

.dark {
  --sui-primary: #91a7ff;
  --sui-primary-foreground: #10194d;
}`

export default function ThemingPage() {
  return (
    <Page
      title="Theming"
      description="The whole look comes from --sui-* tokens. Change one in your CSS and every component follows."
    >
      <Section title="How the tokens work">
        <Prose>
          <p>
            <code>sui</code> is short for Stylebase UI. The style item writes
            the <code>--sui-*</code> tokens into your main CSS file: light
            values on <code>:root</code>, dark values on <code>.dark</code>.
          </p>
          <p>
            Each token drives the Tailwind class with the same name:{" "}
            <code>--sui-card</code> is <code>bg-card</code>,{" "}
            <code>--sui-muted-foreground</code> is{" "}
            <code>text-muted-foreground</code>. shadcn's own variables such as{" "}
            <code>--background</code> and <code>--primary</code> read from them,
            so any shadcn component you add picks up your theme too.
          </p>
        </Prose>
      </Section>

      <Section title="Tokens">
        <div className="overflow-hidden rounded-xl bg-card shadow-card">
          <table className="w-full text-left">
            <thead className="bg-muted">
              <tr>
                <th className="px-4 py-2.5 font-medium">Token</th>
                <th className="px-4 py-2.5 font-medium">Controls</th>
              </tr>
            </thead>
            {tokens.map(([group, rows]) => (
              <tbody key={group}>
                <tr className="border-t">
                  <td
                    colSpan={2}
                    className="px-4 pt-3 pb-1 text-xs font-medium text-muted-foreground"
                  >
                    {group}
                  </td>
                </tr>
                {rows.map(([token, use]) => (
                  <tr key={token} className="align-top">
                    <td className="px-4 py-1.5 font-mono text-xs whitespace-nowrap">
                      {token}
                    </td>
                    <td className="px-4 py-1.5 text-muted-foreground">{use}</td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
        <Prose>
          <p>
            See the current values on <Link href="/colors">Colors</Link>,{" "}
            <Link href="/radius">Radius</Link> and{" "}
            <Link href="/shadows">Shadows</Link>.
          </p>
        </Prose>
      </Section>

      <Section title="Make it your brand">
        <Prose>
          <p>
            Override the tokens you want in your CSS, after the style's blocks.
            This makes the primary action blue and the corners a little rounder:
          </p>
        </Prose>
        <pre className="overflow-x-auto rounded-lg bg-muted px-3 py-2.5 font-mono text-xs leading-relaxed shadow-[inset_0_0_0_0.5px_var(--border)]">
          {example}
        </pre>
        <Prose>
          <p>
            Keep pairs readable together: when you change{" "}
            <code>--sui-primary</code>, check{" "}
            <code>--sui-primary-foreground</code> on top of it, and when you
            change a status color, change its soft fill too, such as{" "}
            <code>--sui-success</code> with <code>--sui-success-soft</code>.
          </p>
        </Prose>
      </Section>

      <Section title="Theme one area">
        <Prose>
          <p>
            Tokens are plain CSS variables, so they follow the cascade. Set them
            on a class to theme one part of a page, like a marketing section or
            an embedded widget:
          </p>
        </Prose>
        <CodeBlock>{`.promo { --sui-primary: #e8590c; --sui-radius: 999px; }`}</CodeBlock>
      </Section>

      <Section title="Fonts">
        <Prose>
          <p>
            <code>--sui-font</code> is Inter. To use another font, install it
            (for example from Fontsource), import it at the top of your CSS, and
            point the token at it:
          </p>
        </Prose>
        <CodeBlock>{`--sui-font: "Plus Jakarta Sans Variable", ui-sans-serif, system-ui, sans-serif;`}</CodeBlock>
      </Section>

      <Section title="Dark mode">
        <Prose>
          <p>
            Dark mode turns on when <code>&lt;html&gt;</code> has the{" "}
            <code>dark</code> class. The <code>.dark</code> block swaps the
            token values, so components don't need <code>dark:</code> classes
            for color. Toggle the class with your framework's theme provider or
            a few lines of script.
          </p>
        </Prose>
      </Section>
    </Page>
  )
}
