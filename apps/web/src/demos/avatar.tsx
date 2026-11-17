import type { ComponentType } from "react"

import { Avatar, AvatarGroup } from "../../registry/stylebase/ui/avatar"

// The preview: a release card with the people on it as a group, then a list
// of pictures, initials, an agent at work and a workspace.

const css = `
.avt-demo { grid-template-columns: minmax(0px, 380px); place-content: center; width: 100%; display: grid; }
.avt-demo__card { box-sizing: border-box; -webkit-font-smoothing: antialiased; background: rgb(255, 255, 255); border-radius: 10px; min-width: 0px; font-family: Inter, ui-sans-serif, system-ui, sans-serif; display: grid; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
.avt-demo__head { justify-content: space-between; align-items: center; gap: 12px; height: 48px; padding: 0px 16px; display: flex; box-shadow: rgba(0, 0, 0, 0.06) 0px -0.5px inset; }
.avt-demo__title { white-space: nowrap; text-overflow: ellipsis; color: rgba(0, 0, 0, 0.88); min-width: 0px; font-size: 13px; font-weight: 500; line-height: 20px; overflow: hidden; }
.avt-demo__list { margin: 0px; padding: 6px 0px; list-style: none; }
.avt-demo__row { align-items: center; gap: 12px; height: 48px; padding: 0px 16px; display: flex; }
.avt-demo__text { flex: 1 1 0%; min-width: 0px; display: grid; }
.avt-demo__name, .avt-demo__meta { white-space: nowrap; text-overflow: ellipsis; overflow: hidden; }
.avt-demo__name { color: rgba(0, 0, 0, 0.88); font-size: 13px; font-weight: 500; line-height: 20px; }
.avt-demo__meta { color: rgba(0, 0, 0, 0.45); font-size: 12px; line-height: 16px; }
:where(.dark, [data-theme="dark"]) .avt-demo__card { background: rgb(28, 28, 30); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .avt-demo__head { box-shadow: rgba(255, 255, 255, 0.08) 0px -0.5px inset; }
:where(.dark, [data-theme="dark"]) :is(.avt-demo__title, .avt-demo__name) { color: rgba(255, 255, 255, 0.9); }
:where(.dark, [data-theme="dark"]) .avt-demo__meta { color: rgba(255, 255, 255, 0.45); }
.stage:has(.avt-demo) { height: 520px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.avt-demo) { height: auto; min-height: 520px; padding: 24px 12px; }
}
.doc-card__preview .avt-demo { zoom: 0.56; grid-template-columns: 380px; }
`

const people = [
  {
    name: "Mara Lindqvist",
    src: "/avatars/mara.jpg",
    status: "online",
    meta: "Design lead",
  },
  {
    name: "Jonas Weber",
    src: "/avatars/jonas.jpg",
    status: "away",
    meta: "Reviewing PR #482",
  },
  { name: "Priya Raman", status: "busy", meta: "In a call until 15:30" },
  { name: "Christopher Montgomery III", meta: "Joined yesterday" },
] as const

const AvatarDemo: ComponentType = () => (
  <div className="avt-demo">
    <style href="demo-avatar" precedence="default">
      {css}
    </style>
    <div className="avt-demo__card">
      <div className="avt-demo__head">
        <span className="avt-demo__title">Release 4.2</span>
        <AvatarGroup
          size={24}
          max={4}
          total={9}
          aria-label="9 people on this release"
        >
          <Avatar name="Mara Lindqvist" src="/avatars/mara.jpg" />
          <Avatar name="Triage agent" kind="agent" seed="triage" />
          <Avatar name="Jonas Weber" src="/avatars/jonas.jpg" />
          <Avatar name="Priya Raman" />
          <Avatar name="Sofia Costa" src="/avatars/sofia.jpg" />
        </AvatarGroup>
      </div>
      <ul className="avt-demo__list">
        {people.map((person) => (
          <li key={person.name} className="avt-demo__row">
            <Avatar
              name={person.name}
              src={"src" in person ? person.src : undefined}
              status={"status" in person ? person.status : undefined}
              aria-hidden
            />
            <span className="avt-demo__text">
              <span className="avt-demo__name">{person.name}</span>
              <span className="avt-demo__meta">{person.meta}</span>
            </span>
          </li>
        ))}
        <li className="avt-demo__row">
          <Avatar
            name="Triage agent"
            kind="agent"
            seed="triage"
            working
            aria-hidden
          />
          <span className="avt-demo__text">
            <span className="avt-demo__name">Triage agent</span>
            <span className="avt-demo__meta">
              Writing the summary for 14 tickets
            </span>
          </span>
        </li>
        <li className="avt-demo__row">
          <Avatar name="Northwind" shape="square" aria-hidden />
          <span className="avt-demo__text">
            <span className="avt-demo__name">Northwind</span>
            <span className="avt-demo__meta">Workspace · 24 members</span>
          </span>
        </li>
      </ul>
    </div>
  </div>
)

export default { clean: AvatarDemo }
