import { CodeBlock, Link, Page, Prose, Section } from "@/components/docs"

// The --sui-* tokens. Each one drives the Tailwind class with the same name.
const tokens = [
  [
    "Type and shape",
    [
      ["--sui-font", "Body and heading font (font-sans)"],
      ["--sui-font-mono", "Code, keys and IDs (font-mono)"],
      [
        "--sui-font-jakarta, --sui-font-pixel",
        "Optional fonts from the fonts item",
      ],
      ["--sui-radius-sm", "Chips and small inner parts (rounded-sm)"],
      ["--sui-radius", "Buttons, fields and other controls (rounded-lg)"],
      ["--sui-radius-lg", "Cards, menus and popups (rounded-xl)"],
    ],
  ],
  [
    "Surfaces",
    [
      ["--sui-background", "Page background"],
      ["--sui-surface", "Cards, fields and raised chips"],
      ["--sui-overlay", "Menus, selects and other floating layers"],
      ["--sui-subtle", "Subtle fills: hover rows, code, read-only fields"],
      ["--sui-sidebar", "App sidebar background"],
      ["--sui-sidebar-accent", "Active item in the sidebar"],
    ],
  ],
  [
    "Text",
    [
      ["--sui-main", "Main text, labels and titles"],
      ["--sui-muted", "Hints, descriptions and metadata"],
      ["--sui-placeholder", "Placeholder text in fields"],
    ],
  ],
  [
    "Borders",
    [
      ["--sui-border", "Hairline dividers and edges"],
      ["--sui-border-strong", "Control outlines, such as an empty checkbox"],
    ],
  ],
  [
    "Actions",
    [
      ["--sui-primary", "Primary buttons and checked controls"],
      ["--sui-on-primary", "Text and icons on primary"],
      ["--sui-focus", "Keyboard focus ring"],
    ],
  ],
  [
    "Status",
    [
      ["--sui-danger", "Errors and destructive actions"],
      ["--sui-warning", "Warnings"],
      ["--sui-success", "Success"],
      ["--sui-info", "Neutral notices"],
      [
        "--sui-*-soft",
        "Tinted fill behind each status color, such as --sui-success-soft",
      ],
    ],
  ],
  [
    "Palette",
    [
      [
        "--sui-blue, green, amber, orange, red, pink, purple, teal, cyan",
        "Accent colors for avatars, tags, labels and charts, such as bg-blue. Charts 1 to 5 use blue, green, amber, purple and teal.",
      ],
    ],
  ],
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
  --sui-focus: rgba(59, 91, 219, 0.6);
  --sui-radius: 10px;
}

.dark {
  --sui-primary: #91a7ff;
  --sui-on-primary: #10194d;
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
            <code>--sui-surface</code> is <code>bg-surface</code>,{" "}
            <code>--sui-muted</code> is <code>text-muted</code>. shadcn's own
            variables such as <code>--background</code> and{" "}
            <code>--primary</code> read from them, so any shadcn component you
            add picks up your theme too.
          </p>
          <p>
            One name means two things: <code>text-muted</code> is the quiet text
            color, while <code>bg-muted</code> keeps shadcn's meaning, the quiet
            fill, so stock shadcn components still look right. In your own code,
            use <code>bg-subtle</code> for that fill.
          </p>
        </Prose>
      </Section>

      <Section title="Tokens">
        <div className="overflow-hidden rounded-xl bg-surface shadow-card">
          <table className="w-full text-left">
            <thead className="bg-subtle">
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
                    className="px-4 pt-3 pb-1 text-xs font-medium text-muted"
                  >
                    {group}
                  </td>
                </tr>
                {rows.map(([token, use]) => (
                  <tr key={token} className="align-top">
                    <td className="px-4 py-1.5 font-mono text-xs whitespace-nowrap">
                      {token}
                    </td>
                    <td className="px-4 py-1.5 text-muted">{use}</td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
        <Prose>
          <p>
            See the current values on <Link href="/docs/colors">Colors</Link>,{" "}
            <Link href="/docs/radius">Radius</Link> and{" "}
            <Link href="/docs/shadows">Shadows</Link>.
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
        <pre className="overflow-x-auto rounded-lg bg-subtle px-3 py-2.5 font-mono text-xs leading-relaxed shadow-[inset_0_0_0_0.5px_var(--sui-border)]">
          {example}
        </pre>
        <Prose>
          <p>
            Keep pairs readable together: when you change{" "}
            <code>--sui-primary</code>, check <code>--sui-on-primary</code> on
            top of it, and when you change a status color, change its soft fill
            too, such as <code>--sui-success</code> with{" "}
            <code>--sui-success-soft</code>.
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
            <code>--sui-font</code> is Inter and <code>--sui-font-mono</code> is
            Geist Mono. To use another font, install it (for example from
            Fontsource), import it at the top of your CSS, and point the token
            at it:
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
