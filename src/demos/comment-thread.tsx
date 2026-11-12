import {
  AssistantMark,
  CommentThread,
  type ThreadAuthor,
  type ThreadMessage,
} from "../../registry/stylebase/ui/comment-thread"

// The preview: a comment asking the assistant for an edit, its finished edit with details to unfold,
// and a composer – a reply that mentions @Atlas gets an answer after a short think.

const css = `
.thread-demo { display: grid; grid-template-columns: minmax(0, 420px); place-content: center; width: 100%; }
.stage .thread-demo .ui-ctc { --ui-ctc-min-height: 290px; --ui-ctc-max-height: 340px; }
@media (width <= 760px) {
  .stage .thread-demo .ui-ctc { --ui-ctc-min-height: 250px; --ui-ctc-max-height: 280px; }
}
.doc-card__preview .thread-demo { position: absolute; inset: 0; grid-template-columns: auto; }
.doc-card__preview .thread-demo .ui-ctc { zoom: 0.6; width: 420px; max-width: none; }
`

const atlas: ThreadAuthor = {
  name: "Atlas",
  avatar: <AssistantMark />,
  assistant: true,
}
const minutesAgo = (n: number) => Date.now() - n * 60_000

const messages: ThreadMessage[] = [
  {
    id: "1",
    author: { name: "Lena Lindqvist", avatar: "/avatars/lena.jpg" },
    createdAt: minutesAgo(3),
    text: "/edit Rename every “customers” to “members” on the pricing page.",
  },
  {
    id: "2",
    author: atlas,
    createdAt: minutesAgo(1),
    text: "",
    status: "Edit completed",
    details: [
      "Renamed 12 mentions in 3 sections",
      "Kept “customer support” as it is",
      "Left the legal pages untouched",
    ],
  },
]

const answers = [
  "Done – I also updated the meta description.",
  "Good catch. I'll leave a note for the copy review.",
  "On it. You'll see the change in a minute.",
]
let answered = 0

function CommentThreadDemo() {
  return (
    <div className="thread-demo">
      <style href="demo-comment-thread" precedence="default">
        {css}
      </style>
      <CommentThread
        messages={messages}
        currentUser={{ name: "Sofia Marin", avatar: "/avatars/sofia.jpg" }}
        assistant={atlas}
        onClose={() => {}}
        onReply={(text) => {
          // Only a reply that asks @Atlas gets an answer
          if (!/@atlas/i.test(text)) return
          const reply = answers[answered++ % answers.length]
          return new Promise<ThreadMessage>((resolve) =>
            setTimeout(
              () =>
                resolve({
                  id: `a-${Date.now()}`,
                  author: atlas,
                  createdAt: Date.now(),
                  text: reply,
                }),
              1400
            )
          )
        }}
      />
    </div>
  )
}

export default { clean: CommentThreadDemo }
