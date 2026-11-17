<script lang="ts">
/*
 * AvatarGroup – avatars that overlap, each cut out of the one before by a ring in the background color, ending in +N.
 * Styled by Avatar.vue's <style> block.
 */
import {
  Comment,
  Fragment,
  cloneVNode,
  defineComponent,
  h,
  type PropType,
  type SlotsType,
  type VNode,
} from "vue"

import Avatar, { SIZES, type AvatarSize } from "./Avatar.vue"

/** The slot's elements, without comments, empty text or the fragments v-for leaves around them */
function elements(nodes: VNode[] | undefined): VNode[] {
  return (nodes ?? []).flatMap((node) =>
    node.type === Fragment
      ? elements(node.children as VNode[])
      : node.type === Comment || typeof node.type === "symbol"
        ? []
        : [node]
  )
}

export default defineComponent({
  name: "AvatarGroup",
  props: {
    /** How many avatars show before the rest becomes +N */
    max: { type: Number, default: 4 },
    /** The size of every avatar in the group and of the +N */
    size: { type: Number as PropType<AvatarSize>, default: 32 },
    /** How many there are in all, when you pass only the first few – +N counts from it */
    total: { type: Number, default: undefined },
  },
  slots: Object as SlotsType<{
    /** The Avatars */
    default?: () => VNode[]
  }>,
  setup(props, { slots }) {
    return () => {
      const items = elements(slots.default?.())
      const scale = SIZES.includes(props.size) ? props.size : 32
      const limit = Math.max(
        1,
        Math.floor(Number.isFinite(props.max) ? props.max : 4)
      )
      const all = Math.max(
        items.length,
        Math.floor(Number.isFinite(props.total) ? (props.total as number) : 0)
      )
      const shown = items.slice(0, limit)
      const more = all - shown.length
      const lastProps = shown[shown.length - 1]?.props
      // The +N takes the last avatar's shape – one it can draw, as the avatar itself does
      const last =
        lastProps?.shape === "circle" || lastProps?.shape === "square"
          ? lastProps.shape
          : lastProps?.kind === "agent"
            ? "square"
            : "circle"

      return h("div", { role: "group", class: "ui-avtc__group", "data-size": scale }, [
        ...shown.map((item) =>
          item.type === Avatar ? cloneVNode(item, { size: scale }) : item
        ),
        more > 0
          ? h(
              "span",
              {
                class: "ui-avtc__more",
                "data-shape": last,
                role: "img",
                "aria-label": `${new Intl.NumberFormat().format(more)} more`,
              },
              more > 99 ? "99+" : `+${more}`
            )
          : null,
      ])
    }
  },
})
</script>
