import { Link, Page, Prose, Section } from "@/components/docs"
import { platform, platformUrl } from "@/platform"
import { routes } from "@/routes"

// The Introduction of ios.stylebase.dev and android.stylebase.dev

const ios = platform === "ios"

const copy = ios
  ? {
      description:
        "Stylebase for iOS: SwiftUI components with the web's tokens, sizes and states.",
      what: (
        <>
          <p>
            Stylebase for iOS is the Stylebase design system written in SwiftUI.
            It ships as a Swift package named <code>Stylebase</code>, with Inter
            bundled and no other dependencies.
          </p>
          <p>
            The components style the system controls rather than replace them: a
            Button is a SwiftUI <code>Button</code> with a button style, a
            Switch is a <code>Toggle</code> with a toggle style. VoiceOver, Full
            Keyboard Access and Dynamic Type work as they do on any system
            control.
          </p>
        </>
      ),
      platformNotes: [
        "Text follows Dynamic Type; each style grows relative to the system text style of the same name.",
        "Touch areas are at least 44pt, without changing how big a control looks.",
        "With Reduce Motion on, motion stops and changes are instant.",
      ],
      theme: (
        <>
          Pass a changed <code>StylebaseTheme</code> to{" "}
          <code>.stylebaseTheme(_:)</code> to change colors, radius or shadows
          for a whole view tree.
        </>
      ),
    }
  : {
      description:
        "Stylebase for Android: Jetpack Compose components with the web's tokens, sizes and states.",
      what: (
        <>
          <p>
            Stylebase for Android is the Stylebase design system written in
            Jetpack Compose. It is built on Compose foundation and ui, not
            Material, with Inter as its font.
          </p>
          <p>
            Add it from Maven Central as <code>dev.stylebase:stylebase</code>,
            or copy the module's sources into your project. Each component sets its TalkBack
            role, state and label, and grows with the system font size.
          </p>
        </>
      ),
      platformNotes: [
        "Text sizes are in sp, so each style grows with the system font size.",
        "Touch areas are at least 48dp, without changing how big a control looks.",
        "Animations follow the system animation speed, and layouts mirror in right-to-left languages.",
      ],
      theme: (
        <>
          Wrap your screens in <code>StylebaseTheme</code> once. Pass it changed{" "}
          <code>colors</code>, <code>shape</code> or <code>shadows</code> to
          change them for everything inside.
        </>
      ),
    }

const nextSteps = [
  ["/docs/installation", "Installation", "Add Stylebase to your app."],
  ["/docs/colors", "Colors", "The tokens every component reads."],
  ["/docs/components/button", "Button", "The first component, state by state."],
] as const

export default function NativeIntroductionPage() {
  // One row per sidebar section, or per category where a section has them
  const rows: [string, typeof routes][] = []
  for (const route of routes) {
    if (route.group === "Docs" || route.title === "Overview") continue
    const label = route.category
      ? `${route.group} · ${route.category}`
      : route.group
    const row = rows.find(([name]) => name === label)
    if (row) row[1].push(route)
    else rows.push([label, [route]])
  }

  return (
    <Page title="Introduction" description={copy.description}>
      <Section title="What it is">
        <Prose>{copy.what}</Prose>
      </Section>

      <Section title="Same design as the web">
        <Prose>
          <p>
            One token file sets every color, radius, shadow, text size and
            duration, for the web and for iOS and Android. Each component's
            sizes and colors are generated from its web version, and tests check
            every state against the web's size, within 1{ios ? "pt" : "dp"}.
            Change a token or a component on the web, and the native code is
            regenerated to match.
          </p>
          <ul>
            {copy.platformNotes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
          <p>{copy.theme}</p>
        </Prose>
      </Section>

      <Section title="What's inside">
        <Prose>
          <p>
            {routes.filter((route) => route.group === "Components").length}{" "}
            components so far; more follow. The{" "}
            <a href={platformUrl("web", "/docs/components")}>web site</a> has
            the full set.
          </p>
        </Prose>
        <div className="overflow-hidden rounded-xl bg-surface shadow-card">
          <table className="w-full text-left">
            <thead className="bg-subtle">
              <tr>
                <th className="w-56 px-4 py-2.5 font-medium">Group</th>
                <th className="px-4 py-2.5 font-medium">Pages</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(([label, members]) => (
                <tr key={label} className="border-t align-top">
                  <td className="px-4 py-3 font-medium">{label}</td>
                  <td className="px-4 py-3 leading-relaxed text-muted">
                    {members.map((route, index) => (
                      <span key={route.path}>
                        {index > 0 && ", "}
                        <Link
                          href={route.path}
                          className="transition-colors hover:text-main hover:underline"
                        >
                          {route.title}
                        </Link>
                      </span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="Reading a component page">
        <Prose>
          <ul>
            <li>
              <strong>Preview.</strong> Each card is a snapshot test image of
              one state, shown at actual size: one {ios ? "point" : "dp"} is one
              pixel on this page.
            </li>
            <li>
              <strong>Text size.</strong> Switch to <em>Largest text</em> to see
              the same states at the largest {ios ? "Dynamic Type" : "font"}{" "}
              size.
            </li>
            <li>
              <strong>Light and dark.</strong> Switch the theme at the top right
              to see both.
            </li>
          </ul>
        </Prose>
      </Section>

      <Section title="Next steps">
        <div className="grid gap-3 sm:grid-cols-3">
          {nextSteps.map(([href, label, text]) => (
            <Link
              key={href}
              href={href}
              className="flex flex-col gap-1 rounded-xl bg-surface p-4 shadow-card transition-shadow hover:shadow-card-hover"
            >
              <span className="font-medium">{label}</span>
              <span className="text-muted">{text}</span>
            </Link>
          ))}
        </div>
      </Section>
    </Page>
  )
}
