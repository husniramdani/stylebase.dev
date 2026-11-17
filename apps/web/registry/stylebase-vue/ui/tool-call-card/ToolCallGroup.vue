<script lang="ts">
import {
  camelize,
  defineComponent,
  Fragment,
  h,
  onMounted,
  onUpdated,
  ref,
  useId,
  type Component,
  type VNode,
} from "vue"

import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from "@ui-sdk/vue/collapsible"
import ToolCallCard from "./ToolCallCard.vue"
import { Chevron, formatMs, useStopwatch, WrenchIcon } from "./lib"

/** What the group reads from each card's props */
type Call = {
  icon?: Component
  status?: string
  startedAt?: number
  duration?: number
}

// The cards among the slot's nodes – v-for and v-if wrap them in fragments and comments
const flat = (nodes: VNode[]): VNode[] =>
  nodes.flatMap((n) =>
    n.type === Fragment && Array.isArray(n.children) ? flat(n.children as VNode[]) : [n]
  )
const propsOf = (v: VNode) =>
  Object.fromEntries(
    Object.entries(v.props ?? {}).map(([k, value]) => [camelize(k), value])
  ) as Call

/**
 * Folds several ToolCallCards into one quiet line: "Used 3 tools · 2.4s", with their icons stacked.
 * Its styles are in ToolCallCard.vue, which loads with it through index.ts.
 */
/** UI SDK's props for a part without its data-* attributes, which Stylebase doesn't use */
const bare = (part: Record<string, any>) =>
  Object.fromEntries(Object.entries(part).filter(([key]) => !key.startsWith("data-")))

export default defineComponent({
  name: "ToolCallGroup",
  props: {
    /** Label once all calls are done – defaults to "Used 3 tools" */
    label: { type: String, default: undefined },
    /** Label while any call is running */
    runningLabel: { type: String, default: "Using tools…" },
    /** Total duration in ms – otherwise the sum of the cards' durations, or the time measured while running */
    duration: { type: Number, default: undefined },
    /** Start expanded when unbound */
    defaultOpen: Boolean,
    /** Expanded state – bind it with v-model:open */
    open: { type: Boolean, default: undefined },
  },
  emits: ["update:open"],
  setup(props, { slots, emit }) {
    const id = useId()
    const openState = ref(props.defaultOpen)

    // Time spent with tools running, added up across stretches (e.g. a pause before a retry) – synced after each
    // render with what that render read from the cards
    const { ms: measured, sync } = useStopwatch(true)
    let last: [boolean, number | undefined] = [false, undefined]
    const after = () => sync(...last)
    onMounted(after)
    onUpdated(after)

    return () => {
      const children = slots.default?.() ?? []
      // Read the cards' props to summarise them in the header
      const calls = flat(children)
        .filter((v) => v.type === ToolCallCard)
        .map(propsOf)
      const open = props.open ?? openState.value
      const running = calls.some((c) => c.status === "running")
      const failed = calls.filter((c) => c.status === "error").length

      // Counts from the earliest running card that knows when it started, so the group never shows less than its cards
      const since = calls.reduce<number | undefined>(
        (min, c) =>
          c.status === "running" && c.startedAt != null && (min == null || c.startedAt < min)
            ? c.startedAt
            : min,
        undefined
      )
      last = [running, since]
      const sum =
        calls.length && calls.every((c) => c.duration != null)
          ? calls.reduce((t, c) => t + (c.duration ?? 0), 0)
          : null
      const ms = running ? measured.value : (props.duration ?? sum ?? measured.value)

      const count = `Used ${calls.length.toLocaleString("en-US")} ${calls.length === 1 ? "tool" : "tools"}`
      const title = running ? props.runningLabel : (props.label ?? count)
      const icons = calls.slice(-3)

      const toggle = (next: boolean) => {
        if (props.open === undefined) openState.value = next
        emit("update:open", next)
      }
      // UI SDK's collapsible folds the list
      return h(
        Collapsible,
        { open, onOpenChange: toggle },
        {
          render: ({ props: root }: { props: Record<string, any> }) =>
      h(
        "div",
        {
          ...bare(root),
          class: "ui-tclc-group",
          "data-running": running || undefined,
          "data-open": open || undefined,
        },
        [
          h(
            "span",
            { class: "ui-tclc-sr", role: "status", "aria-live": "polite" },
            running ? props.runningLabel : `${count}${failed ? `, ${failed} failed` : ""}`
          ),
          h(CollapsibleTrigger, null, {
            render: ({ props: part }: { props: Record<string, any> }) =>
          h(
            "button",
            {
              ...bare(part),
              type: "button",
              class: "ui-tclc-group__head",
              "aria-controls": `${id}-list`,
            },
            [
              h(
                "span",
                { class: "ui-tclc-group__stack", "aria-hidden": "true" },
                icons.map((c, i) =>
                  h("span", { class: "ui-tclc__icon", key: calls.length - icons.length + i }, [
                    h(c.icon ?? WrenchIcon),
                  ])
                )
              ),
              h("span", { class: "ui-tclc-group__title", key: running ? "busy" : "done" }, [
                h(
                  "span",
                  {
                    class: running
                      ? "ui-tclc-group__label ui-tclc__shine"
                      : "ui-tclc-group__label",
                    "data-text": title,
                  },
                  title
                ),
                !running && failed > 0
                  ? h("span", { class: "ui-tclc-group__failed" }, ["· ", String(failed), " failed"])
                  : null,
                ms != null
                  ? h("span", { class: "ui-tclc-group__time" }, ["· ", formatMs(ms, running)])
                  : null,
              ]),
              h(Chevron),
            ]
          ),
          }),
          h(CollapsiblePanel, { keepMounted: true }, {
            render: ({ props: part }: { props: Record<string, any> }) =>
          h("div", { ...bare(part), hidden: undefined, class: "ui-tclc__body", id: `${id}-list`, inert: !open }, [
            h("div", { class: "ui-tclc__clip" }, [
              h("div", { class: "ui-tclc-group__list" }, children),
            ]),
          ]),
          }),
        ]
      ),
        }
      )
    }
  },
})
</script>
