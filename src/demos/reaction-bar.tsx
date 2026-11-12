import { ReactionBar as Clean } from "../../registry/stylebase/ui/reaction-bar"
import { ReactionBar as Classic } from "../../registry/stylebase/ui/reaction-bar-classic"

const css = `
.reaction-demo { grid-template-columns: minmax(0, 1fr); place-items: center; width: 100%; display: grid; }
.doc-card__preview .reaction-demo { position: absolute; inset: 0; }
.doc-card__preview .reaction-demo .ui-rb { zoom: 0.9; }
.stage .reaction-demo .ui-rbc { zoom: 1.3; }
.doc-card__preview .reaction-demo .ui-rbc { zoom: 1.15; }
`

const reactions = {
  like: { count: 128 },
  comment: { count: 24 },
  repost: { count: 9 },
}

function CleanDemo() {
  return (
    <div className="reaction-demo">
      <style href="demo-reaction-bar" precedence="default">
        {css}
      </style>
      <Clean reactions={reactions} />
    </div>
  )
}

function ClassicDemo() {
  return (
    <div className="reaction-demo">
      <style href="demo-reaction-bar" precedence="default">
        {css}
      </style>
      <Classic reactions={reactions} />
    </div>
  )
}

export default { clean: CleanDemo, classic: ClassicDemo }
