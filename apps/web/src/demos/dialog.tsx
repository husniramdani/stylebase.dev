import {
  useLayoutEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react"

import { Button } from "../../registry/stylebase/ui/button"
import { AlertDialog, Dialog } from "../../registry/stylebase/ui/dialog"

// The preview: a list of agents. Edit opens a dialog with the agent's name and
// instructions, open from the start; the bin asks to confirm the delete, then
// the row turns into an Undo line.

const css = `
.dlg-demo { --dlg-demo-ink: #000000e0; --dlg-demo-muted: #00000073; --dlg-demo-label: #0000009c; width: 100%; font-family: var(--sb-font,"Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif); color: var(--dlg-demo-ink); -webkit-font-smoothing: antialiased; grid-template-columns: minmax(0px, 560px); place-content: center; font-size: 13px; line-height: 20px; display: grid; }
:where(.dark, [data-theme="dark"]) .dlg-demo { --dlg-demo-ink: #ffffffe6; --dlg-demo-muted: #ffffff75; --dlg-demo-label: #ffffff9e; }
.dlg-demo__frame { box-sizing: border-box; background: rgb(255, 255, 255); border-radius: 12px; min-width: 0px; height: 420px; position: relative; overflow: hidden; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
.dlg-demo__top { align-items: center; gap: 6px; height: 44px; padding: 0px 16px; display: flex; box-shadow: rgba(0, 0, 0, 0.06) 0px -0.5px inset; }
.dlg-demo__heading { letter-spacing: 0.5px; text-transform: uppercase; color: var(--dlg-demo-label); font-size: 10px; font-weight: 500; line-height: 16px; }
.dlg-demo__count { color: var(--dlg-demo-muted); font-size: 12px; line-height: 16px; }
.dlg-demo__list { margin: 0px; padding: 4px 0px; list-style: none; display: grid; }
.dlg-demo__row { align-items: center; gap: 12px; height: 60px; padding: 0px 12px 0px 16px; display: flex; box-shadow: rgba(0, 0, 0, 0.05) 0px -0.5px inset; }
.dlg-demo__text { flex: 1 1 0%; min-width: 0px; display: grid; }
.dlg-demo__name { color: rgb(0, 0, 0); white-space: nowrap; text-overflow: ellipsis; font-weight: 500; overflow: hidden; }
.dlg-demo__meta { color: var(--dlg-demo-muted); white-space: nowrap; text-overflow: ellipsis; font-size: 12px; line-height: 16px; overflow: hidden; }
.dlg-demo__gone { min-width: 0px; color: var(--dlg-demo-muted); white-space: nowrap; text-overflow: ellipsis; flex: 1 1 0%; overflow: hidden; }
.dlg-demo__tools { flex: 0 0 auto; align-items: center; gap: 4px; display: flex; }
.dlg-demo__mark { --dlg-demo-mark: #0060e2c7; flex: 0 0 auto; grid-template-columns: repeat(3, 3px); grid-auto-rows: 3px; place-content: center; gap: 1.5px; width: 16px; height: 16px; display: grid; }
.dlg-demo__mark i { background: var(--dlg-demo-mark); opacity: 0; border-radius: 0.75px; }
.dlg-demo__mark i[data-on] { opacity: 1; }
.dlg-demo__mark[data-tone="purple"] { --dlg-demo-mark: #a651f0; }
.dlg-demo__form { gap: 14px; display: grid; }
.dlg-demo__field { color: var(--dlg-demo-label); gap: 6px; font-size: 12px; font-weight: 500; line-height: 16px; display: grid; }
.dlg-demo__input { box-sizing: border-box; width: 100%; min-height: 32px; font-style: inherit; font-variant: inherit; font-stretch: inherit; font-family: inherit; font-optical-sizing: inherit; font-size-adjust: inherit; font-kerning: inherit; font-feature-settings: inherit; font-variation-settings: inherit; font-language-override: inherit; color: var(--dlg-demo-ink); resize: none; background: rgb(255, 255, 255); border: 0px; border-radius: 8px; margin: 0px; padding: 6px 10px; font-size: 13px; font-weight: 400; line-height: 20px; transition: box-shadow 0.14s; box-shadow: rgba(0, 0, 0, 0.12) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.04) 0px 1px 2px; }
.dlg-demo__input:focus { outline: none; box-shadow: rgba(0, 0, 0, 0.28) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.07) 0px 1px 3px; }
:where(.dark, [data-theme="dark"]) .dlg-demo__frame { background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .dlg-demo__top { box-shadow: rgba(255, 255, 255, 0.08) 0px -0.5px inset; }
:where(.dark, [data-theme="dark"]) .dlg-demo__row { box-shadow: rgba(255, 255, 255, 0.06) 0px -0.5px inset; }
:where(.dark, [data-theme="dark"]) .dlg-demo__name { color: rgb(255, 255, 255); }
:where(.dark, [data-theme="dark"]) .dlg-demo__mark[data-tone="blue"] { --dlg-demo-mark: #4d8dffd9; }
:where(.dark, [data-theme="dark"]) .dlg-demo__mark[data-tone="purple"] { --dlg-demo-mark: #b97cf5; }
:where(.dark, [data-theme="dark"]) .dlg-demo__input { background: rgb(35, 35, 38); box-shadow: rgba(255, 255, 255, 0.14) 0px 0px 0px 0.5px; }
:where(.dark, [data-theme="dark"]) .dlg-demo__input:focus { box-shadow: rgba(255, 255, 255, 0.3) 0px 0px 0px 0.5px; }
.stage:has(.dlg-demo) { height: 520px; }
@media (width <= 560px) {
  .stage:has(.dlg-demo) { height: auto; min-height: 520px; padding: 24px 12px; }
}
@media (width <= 560px) {
  .dlg-demo__frame { height: 460px; }
}
@media (pointer: coarse) {
  .dlg-demo__input { min-height: 40px; font-size: 16px; }
}
.doc-card__preview .dlg-demo { zoom: 0.55; grid-template-columns: 560px; }
`

// Icons: Hugeicons Free (MIT) – PencilEdit02 and Delete02, drawn at 14px
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={14}
      height={14}
      viewBox="0 0 24 24"
      fill="none"
      color="currentColor"
      className=""
      strokeWidth={1.6}
      stroke="currentColor"
    >
      {children}
    </svg>
  )
}

const EditIcon = (
  <Icon>
    <path
      d="M16.4249 4.60509L17.4149 3.6151C18.2351 2.79497 19.5648 2.79497 20.3849 3.6151C21.205 4.43524 21.205 5.76493 20.3849 6.58507L19.3949 7.57506M16.4249 4.60509L9.76558 11.2644C9.25807 11.772 8.89804 12.4078 8.72397 13.1041L8 16L10.8959 15.276C11.5922 15.102 12.228 14.7419 12.7356 14.2344L19.3949 7.57506M16.4249 4.60509L19.3949 7.57506"
      stroke="currentColor"
      strokeLinejoin="round"
      strokeWidth={1.6}
    />
    <path
      d="M18.9999 13.5C18.9999 16.7875 18.9999 18.4312 18.092 19.5376C17.9258 19.7401 17.7401 19.9258 17.5375 20.092C16.4312 21 14.7874 21 11.4999 21H11C7.22876 21 5.34316 21 4.17159 19.8284C3.00003 18.6569 3 16.7712 3 13V12.5C3 9.21252 3 7.56879 3.90794 6.46244C4.07417 6.2599 4.2599 6.07417 4.46244 5.90794C5.56879 5 7.21252 5 10.5 5"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
    />
  </Icon>
)

const DeleteIcon = (
  <Icon>
    <path
      d="M19.5 5.5L18.8803 15.5251C18.7219 18.0864 18.6428 19.3671 18.0008 20.2879C17.6833 20.7431 17.2747 21.1273 16.8007 21.416C15.8421 22 14.559 22 11.9927 22C9.42312 22 8.1383 22 7.17905 21.4149C6.7048 21.1257 6.296 20.7408 5.97868 20.2848C5.33688 19.3626 5.25945 18.0801 5.10461 15.5152L4.5 5.5"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth={1.6}
    />
    <path
      d="M3 5.5H21M16.0557 5.5L15.3731 4.09173C14.9196 3.15626 14.6928 2.68852 14.3017 2.39681C14.215 2.3321 14.1231 2.27454 14.027 2.2247C13.5939 2 13.0741 2 12.0345 2C10.9688 2 10.436 2 9.99568 2.23412C9.8981 2.28601 9.80498 2.3459 9.71729 2.41317C9.32164 2.7167 9.10063 3.20155 8.65861 4.17126L8.05292 5.5"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth={1.6}
    />
    <path
      d="M9.5 16.5L9.5 10.5"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth={1.6}
    />
    <path
      d="M14.5 16.5L14.5 10.5"
      stroke="currentColor"
      strokeLinecap="round"
      strokeWidth={1.6}
    />
  </Icon>
)

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms))

type Agent = {
  id: string
  name: string
  when: string
  instructions: string
  runs: number
  tone: "blue" | "purple"
  deleted?: boolean
}

const AGENTS: Agent[] = [
  {
    id: "release-notes",
    name: "Release notes writer",
    when: "Every Monday · posts to #eng-updates",
    instructions:
      "Sum up last week's merged pull requests in plain words. Group them by area, leave out chores and dependency bumps.",
    runs: 14,
    tone: "blue",
  },
  {
    id: "inbox-triage",
    name: "Inbox triage",
    when: "On every new email · labels and drafts replies",
    instructions:
      "Label each email by team and urgency. Draft a reply when the answer is in our docs, never send it.",
    runs: 212,
    tone: "purple",
  },
]

const DialogDemo: ComponentType = () => {
  const root = useRef<HTMLDivElement>(null)
  const [agents, setAgents] = useState(AGENTS)
  const [editing, setEditing] = useState<string | null>(AGENTS[0].id)
  // A related card shows the list only
  useLayoutEffect(() => {
    if (root.current?.closest(".doc-card__preview")) setEditing(null)
  }, [])
  const current = agents.find((agent) => agent.id === editing)
  const [name, setName] = useState(AGENTS[0].name)
  const [instructions, setInstructions] = useState(AGENTS[0].instructions)

  const edit = (agent: Agent) => {
    setName(agent.name)
    setInstructions(agent.instructions)
    setEditing(agent.id)
  }
  const save = () => {
    const next = name.trim()
    if (!next) return
    setAgents((all) =>
      all.map((agent) =>
        agent.id === editing ? { ...agent, name: next, instructions } : agent
      )
    )
    setEditing(null)
  }
  const setDeleted = (id: string, deleted: boolean) =>
    setAgents((all) =>
      all.map((agent) => (agent.id === id ? { ...agent, deleted } : agent))
    )

  return (
    <div ref={root} className="dlg-demo">
      <style href="demo-dialog" precedence="default">
        {css}
      </style>
      <section className="dlg-demo__frame" aria-label="Agents">
        <header className="dlg-demo__top">
          <span className="dlg-demo__heading">Agents</span>
          <span className="dlg-demo__count">
            {agents.filter((agent) => !agent.deleted).length}
          </span>
        </header>
        <ul className="dlg-demo__list">
          {agents.map((agent) => (
            <li
              key={agent.id}
              className="dlg-demo__row"
              data-deleted={agent.deleted || undefined}
            >
              {agent.deleted ? (
                <span className="dlg-demo__gone">{agent.name} was deleted</span>
              ) : (
                <>
                  <Mark id={agent.id} tone={agent.tone} />
                  <span className="dlg-demo__text">
                    <span className="dlg-demo__name">{agent.name}</span>
                    <span className="dlg-demo__meta">{agent.when}</span>
                  </span>
                </>
              )}
              <span className="dlg-demo__tools">
                {agent.deleted ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    data-undo={agent.id}
                    onClick={() => setDeleted(agent.id, false)}
                  >
                    Undo
                  </Button>
                ) : (
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={EditIcon}
                    onClick={() => edit(agent)}
                  >
                    Edit
                  </Button>
                )}
                <AlertDialog
                  trigger={
                    agent.deleted ? undefined : (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${agent.name}`}
                        title="Delete"
                        icon={DeleteIcon}
                      />
                    )
                  }
                  title={`Delete ${agent.name}?`}
                  description={`It stops running, and its ${agent.runs} past runs are deleted with it. This can't be undone.`}
                  confirmLabel="Delete agent"
                  cancelLabel="Keep it"
                  danger
                  onConfirm={() =>
                    wait(700).then(() => {
                      setDeleted(agent.id, true)
                      void wait(260).then(() =>
                        root.current
                          ?.querySelector<HTMLElement>(
                            `[data-undo="${agent.id}"]`
                          )
                          ?.focus()
                      )
                    })
                  }
                />
              </span>
            </li>
          ))}
        </ul>
        <Dialog
          contained
          open={!!current}
          onOpenChange={(open) => !open && setEditing(null)}
          title="Edit agent"
          description="Changes apply from its next run."
          footer={
            <>
              <Button variant="secondary" onClick={() => setEditing(null)}>
                Cancel
              </Button>
              <Button disabled={!name.trim()} onClick={save}>
                Save
              </Button>
            </>
          }
        >
          <form
            className="dlg-demo__form"
            onSubmit={(event) => {
              event.preventDefault()
              save()
            }}
          >
            <label className="dlg-demo__field">
              <span>Name</span>
              <input
                className="dlg-demo__input"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={60}
              />
            </label>
            <label className="dlg-demo__field">
              <span>Instructions</span>
              <textarea
                className="dlg-demo__input"
                rows={4}
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
              />
            </label>
          </form>
        </Dialog>
      </section>
    </div>
  )
}

/** The agent's own 3×3 pixel mark, mirrored left to right, from its id */
const pattern = (id: string) => {
  let h = 0
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0
  for (let k = 0; k < 64; k++) {
    const bits = (h >> (k % 26)) & 63
    const cells = [0, 1, 2].flatMap((r) => {
      const a = (bits >> (r * 2)) & 1
      return [a, (bits >> (r * 2 + 1)) & 1, a]
    })
    if (cells.filter(Boolean).length >= 5) return cells
    h = (h * 1103515245 + 12345) >>> 0
  }
  return [1, 0, 1, 0, 1, 0, 1, 0, 1]
}

function Mark({ id, tone }: { id: string; tone: string }) {
  return (
    <span className="dlg-demo__mark" data-tone={tone} aria-hidden="true">
      {pattern(id).map((on, i) => (
        <i key={i} data-on={on ? "" : undefined} />
      ))}
    </span>
  )
}

export default { clean: DialogDemo }
