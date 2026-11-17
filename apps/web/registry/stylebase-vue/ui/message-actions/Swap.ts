import {
  defineComponent,
  h,
  onBeforeUnmount,
  shallowRef,
  watch,
  type VNode,
} from "vue"

type Line = { id: string; nodes: VNode[] }

/** Text that changes without a jump: the old one fades out underneath while the new one fades in */
export default defineComponent({
  name: "MessageActionsSwap",
  props: { id: { type: String, required: true } },
  setup(props, { slots }) {
    // What the last render showed – it becomes the outgoing line when the id changes
    let last: Line | null = null
    const out = shallowRef<Line | null>(null)
    let timer = 0
    watch(
      () => props.id,
      () => {
        out.value = last
        window.clearTimeout(timer)
        timer = window.setTimeout(() => (out.value = null), 300)
      },
      { flush: "sync" }
    )
    onBeforeUnmount(() => window.clearTimeout(timer))
    return () => {
      const nodes = slots.default?.() ?? []
      last = { id: props.id, nodes }
      return h("span", { class: "ui-mac__swap" }, [
        out.value &&
          h(
            "span",
            {
              key: `out-${out.value.id}`,
              class: "ui-mac__swap-item",
              "data-out": "",
              "aria-hidden": "true",
            },
            out.value.nodes
          ),
        h("span", { key: props.id, class: "ui-mac__swap-item" }, nodes),
      ])
    }
  },
})
