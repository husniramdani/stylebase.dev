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

/** Controlled when open is bound, its own state otherwise; opener remembers the trigger for the way back */
export function useOpenState(
  props: { open?: boolean; defaultOpen?: boolean },
  emit: (event: "update:open", open: boolean) => void
) {
  const own = ref(props.defaultOpen ?? false)
  const opener: { current: HTMLElement | null } = { current: null }
  const value = () => (props.open !== undefined ? props.open : own.value)
  const set = (next: boolean) => {
    if (next === value()) return
    if (props.open === undefined) own.value = next
    emit("update:open", next)
  }
  return { value, set, opener }
}

/** The #trigger slot's element with the click that opens it – it is remembered, so the focus comes back to it even in Safari */
export const DialogTrigger: FunctionalComponent<{
  open: boolean
  onOpen: (el: HTMLElement) => void
}> = (props, { slots }) => {
  const node = visible(slots.default?.())[0]
  if (!node) return null
  // The element's own @click runs first; when it calls preventDefault, the dialog stays closed
  return cloneVNode(
    node,
    {
      "aria-haspopup": "dialog",
      "aria-expanded": props.open,
      onClick: (e: MouseEvent) => {
        if (e.defaultPrevented) return
        props.onOpen(e.currentTarget as HTMLElement)
      },
    },
    true
  )
}
DialogTrigger.props = ["open", "onOpen"]

/** The slot's nodes without comments, blank text and wrapping fragments – what actually shows */
export function visible(nodes: VNode[] | undefined): VNode[] {
  return (nodes ?? []).flatMap((node) => {
    if (node.type === Comment) return []
    if (node.type === Fragment) return visible(node.children as VNode[])
    if (node.type === Text && !String(node.children).trim()) return []
    return [node]
  })
}
