import { CodeBlock, Page, Prose, Section } from "@/components/docs"
import { FrameworkPicker } from "@/components/framework-picker"
import { ports } from "@/frameworks"

export default function AgentSkillsPage() {
  return (
    <Page
      item="skill"
      title="Agent skills"
      description="A SKILL.md file that teaches coding agents how to build with Stylebase. Agents that support skills load it when the task needs it."
    >
      <FrameworkPicker
        has={(id) =>
          id === "react" || Boolean(ports[id]?.shared?.includes("skill"))
        }
      />
      <Section title="What it contains">
        <Prose>
          <ul>
            <li>
              How to install items from the <code>@stylebase</code> registry,
              with the CLI for each framework.
            </li>
            <li>
              The list of components, so the agent reuses them instead of
              writing new ones.
            </li>
            <li>The token classes for surfaces, text and status colors.</li>
            <li>
              Shadows instead of borders, the radius scale and the type sizes.
            </li>
            <li>
              Accessibility rules: <code>Field</code> labels and visible focus.
            </li>
          </ul>
        </Prose>
      </Section>

      <Section title="Where it goes">
        <Prose>
          <p>
            The command above writes it to{" "}
            <code>.agents/skills/stylebase/SKILL.md</code>, which Amp, Codex and
            other agents that follow the shared skills folder read. Claude Code
            reads skills from <code>.claude/skills/</code> instead, so copy it
            there:
          </p>
        </Prose>
        <CodeBlock>
          mkdir -p .claude/skills && cp -r .agents/skills/stylebase
          .claude/skills/
        </CodeBlock>
      </Section>

      <Section title="Make it yours">
        <Prose>
          <p>
            The file is plain Markdown in your project. Add your own rules, such
            as which components to prefer for a screen or how your team names
            things. Commit it so everyone's agent works the same way.
          </p>
        </Prose>
      </Section>
    </Page>
  )
}
