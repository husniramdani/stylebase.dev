import {
  Comment,
  Fragment,
  Text,
  cloneVNode,
  ref,
  type FunctionalComponent,
  type VNode,
} from "vue"

// What Dialog and AlertDialog share: the open state and the trigger

/** Controlled when open is bound, its own state otherwise */
export function useOpenState(
  props: { open?: boolean; defaultOpen?: boolean },
  emit: (event: "update:open", open: boolean) => void
) {
  const own = ref(props.defaultOpen ?? false)
  const value = () => (props.open !== undefined ? props.open : own.value)
  const set = (next: boolean) => {
    if (next === value()) return
    if (props.open === undefined) own.value = next
    emit("update:open", next)
  }
  return { value, set }
}

/** The #trigger slot's element with the trigger part's props – the click that opens it, aria-haspopup and the focus back on close */
export const TriggerElement: FunctionalComponent<{
  part: Record<string, unknown>
}> = (props, { slots }) => {
  const node = visible(slots.default?.())[0]
  return node ? cloneVNode(node, props.part, true) : null
}
TriggerElement.props = ["part"]

/** The slot's nodes without comments, blank text and wrapping fragments – what actually shows */
export function visible(nodes: VNode[] | undefined): VNode[] {
  return (nodes ?? []).flatMap((node) => {
    if (node.type === Comment) return []
    if (node.type === Fragment) return visible(node.children as VNode[])
    if (node.type === Text && !String(node.children).trim()) return []
    return [node]
  })
}
