import { CodeBlock, Page, Prose, Section } from "@/components/docs"

const fieldExample = `<Field>
  <FieldLabel>Email</FieldLabel>
  <Input type="email" />
  <FieldDescription>We only use it to sign you in.</FieldDescription>
</Field>`

export default function AccessibilityPage() {
  return (
    <Page
      title="Accessibility"
      description="What the components handle for you, and what is still up to you."
    >
      <Section title="What UI SDK handles">
        <Prose>
          <p>
            Every interactive component is built on a UI SDK primitive, or on a
            native element where the browser already does the work (checkbox and
            switch). That gives you:
          </p>
          <ul>
            <li>
              <strong>Roles and states.</strong> Checkboxes, switches, selects
              and comboboxes expose the right ARIA role and checked, expanded or
              selected state.
            </li>
            <li>
              <strong>Keyboard.</strong> Tab moves between controls, Space and
              Enter activate them, and arrow keys move through lists and
              segmented controls.
            </li>
            <li>
              <strong>Focus.</strong> Menus and lists manage focus while open,
              close on Escape, and return focus to their trigger.
            </li>
          </ul>
        </Prose>
      </Section>

      <Section title="What the styles add">
        <Prose>
          <ul>
            <li>
              <strong>Visible focus.</strong> Buttons, checkboxes, switches and
              segmented controls show a ring in <code>--ring</code> on keyboard
              focus. Text fields and selects firm up their edge with{" "}
              <code>shadow-card-focus</code>.
            </li>
            <li>
              <strong>Errors you can see.</strong> Controls with{" "}
              <code>aria-invalid</code> get a red edge, so the state is visible
              as well as announced.
            </li>
            <li>
              <strong>Touch.</strong> On touch screens, text fields use 16px
              text so phones don't zoom in on focus, and small controls like the
              checkbox have a larger hit area than they look.
            </li>
          </ul>
        </Prose>
      </Section>

      <Section title="Label every control">
        <Prose>
          <p>
            Wrap form controls in <code>Field</code>. It links the label,
            description and error to the control, so screen readers read them
            together:
          </p>
        </Prose>
        <pre className="overflow-x-auto rounded-lg bg-subtle px-3 py-2.5 font-mono text-xs leading-relaxed shadow-[inset_0_0_0_0.5px_var(--sui-border)]">
          {fieldExample}
        </pre>
        <Prose>
          <p>
            Icon-only buttons have no visible text, so give them an{" "}
            <code>aria-label</code>:
          </p>
        </Prose>
        <CodeBlock>{`<Button size="icon" aria-label="Copy link"><CopyIcon /></Button>`}</CodeBlock>
      </Section>

      <Section title="Color contrast">
        <Prose>
          <p>
            <code>text-main</code> is well above the WCAG AA contrast ratio in
            both themes. <code>text-muted</code> is softer, about 3.3:1 on the
            light background, so use it for secondary text such as hints and
            metadata, not for content people must read.
          </p>
          <p>
            Don't rely on color alone for status. Pair the status colors with a
            word or an icon, like "Failed" or "Done".
          </p>
        </Prose>
      </Section>
    </Page>
  )
}
