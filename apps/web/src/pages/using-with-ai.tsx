import { CodeBlock, Link, Page, Prose, Section } from "@/components/docs"

export default function UsingWithAIPage() {
  return (
    <Page
      title="Using with AI"
      description="Coding agents can browse the registry, install items and follow the system's rules."
    >
      <Section title="Why it works well with agents">
        <Prose>
          <p>
            Each component is one readable source file in your project, styled
            with named tokens instead of raw values. An agent can open the file,
            see how it's built, and change it the same way you would.
          </p>
        </Prose>
      </Section>

      <Section title="Connect the shadcn MCP server">
        <Prose>
          <p>
            The shadcn CLI includes an MCP server that lets an agent search and
            install items from the registries in your{" "}
            <code>components.json</code>. After the{" "}
            <Link href="/docs/installation">installation</Link> steps, set it up
            for your client:
          </p>
        </Prose>
        <CodeBlock>pnpm dlx shadcn@latest mcp init --client claude</CodeBlock>
        <Prose>
          <p>
            Other clients: <code>cursor</code>, <code>vscode</code>,{" "}
            <code>codex</code> and <code>opencode</code>. Restart the client,
            then ask in plain words:
          </p>
          <ul>
            <li>"Show me the components in the @stylebase registry."</li>
            <li>
              "Add a sign-in form with an email field and a button from
              @stylebase."
            </li>
          </ul>
        </Prose>
      </Section>

      <Section title="Without MCP">
        <Prose>
          <p>
            Agents that can run commands don't need the server. Ask them to use
            the CLI directly, for example{" "}
            <code>pnpm dlx shadcn@latest add @stylebase/select</code>. Every
            item is also plain JSON at{" "}
            <code>https://stylebase.dev/r/&lt;name&gt;.json</code>, for example{" "}
            <code>/r/button.json</code>.
          </p>
        </Prose>
      </Section>

      <Section title="Teach the rules">
        <Prose>
          <p>
            The MCP server tells an agent what exists. The{" "}
            <Link href="/docs/agent-skills">agent skill</Link> tells it how to
            use it: which tokens to pick, shadows instead of borders, and labels
            on every control.
          </p>
        </Prose>
      </Section>
    </Page>
  )
}
