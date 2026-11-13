<script lang="ts">
/*
 * Text Reveal – a text effect, a single self-contained component.
 * When the text scrolls into view it arrives piece by piece – word by word or letter by letter –
 * each piece fading in out of a soft blur while it rises a little, one after another.
 * Screen readers get the whole sentence at once; the moving pieces are hidden from them.
 * Font, size and color come from the parent. The styles are in the <style> block below.
 */
import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type PropType,
} from "vue"

/** Letters as people see them – a family emoji or a Thai syllable with its marks stays one piece */
const segmenter =
  typeof Intl !== "undefined" && "Segmenter" in Intl
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null
const graphemes = (s: string) =>
  segmenter ? Array.from(segmenter.segment(s), (x) => x.segment) : Array.from(s)

export default defineComponent({
  name: "TextReveal",
  props: {
    /** The text to reveal */
    text: { type: String, required: true },
    /** Reveal word by word or letter by letter */
    by: { type: String as PropType<"word" | "char">, default: "word" },
    /** Time between two pieces, in ms */
    stagger: { type: Number, default: 40 },
    /** Wait before the first piece, in ms */
    delay: { type: Number, default: 0 },
    /** Time each piece takes to arrive, in ms */
    duration: { type: Number, default: 700 },
    /** Element to render */
    as: {
      type: String as PropType<"p" | "h1" | "h2" | "h3" | "span">,
      default: "p",
    },
    /** Reveal only the first time; otherwise it plays again each time it enters the view */
    once: { type: Boolean, default: true },
  },
  setup(props) {
    const el = ref<HTMLElement | null>(null)
    const shown = ref(false)

    let io: IntersectionObserver | undefined
    function observe() {
      io?.disconnect()
      const node = el.value
      if (!node || typeof IntersectionObserver === "undefined") {
        shown.value = true
        return
      }
      const once = props.once
      const observer = new IntersectionObserver(
        (entries) => {
          for (const e of entries) {
            if (e.isIntersecting) {
              shown.value = true
              if (once) observer.disconnect()
            } else if (!once) {
              shown.value = false
            }
          }
        },
        // From the first visible pixel – a long paragraph taller than the screen would never reach 30%
        { threshold: 0 }
      )
      observer.observe(node)
      io = observer
    }
    onMounted(observe)
    watch(() => props.once, observe, { flush: "post" })
    onBeforeUnmount(() => io?.disconnect())

    return () => {
      // Words and the whitespace between them; whitespace stays plain text so lines wrap normally
      let i = 0
      const parts = props.text.split(/(\s+)/).map((part, k) => {
        if (part === "") return null
        if (/^\s+$/.test(part)) return part
        if (props.by === "word")
          return h(
            "span",
            { key: k, class: "ui-trv__p", style: { "--ui-trv-i": i++ } },
            part
          )
        // Letter by letter: the letters of a word sit in one unbreakable group
        return h(
          "span",
          { key: k, class: "ui-trv__w" },
          graphemes(part).map((ch, c) =>
            h(
              "span",
              { key: c, class: "ui-trv__p", style: { "--ui-trv-i": i++ } },
              ch
            )
          )
        )
      })

      return h(
        props.as,
        {
          ref: el,
          class: "ui-trv",
          "data-shown": shown.value ? "" : undefined,
          style: {
            "--ui-trv-stagger": `${props.stagger}ms`,
            "--ui-trv-delay": `${props.delay}ms`,
            "--ui-trv-duration": `${props.duration}ms`,
          },
        },
        [
          h("span", { class: "ui-trv__sr" }, props.text),
          h("span", { "aria-hidden": "true" }, parts),
        ]
      )
    }
  },
})
</script>

<style>
.ui-trv {
  --ui-trv-blur: 8px;
  --ui-trv-rise: 0.35em;
  --ui-trv-ease: cubic-bezier(0.2, 0.7, 0.2, 1);
}
.ui-trv__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
}
.ui-trv__w {
  display: inline-block;
  max-width: 100%;
  white-space: nowrap;
}
/* A word longer than the line breaks inside instead of running past it */
.ui-trv__p, .ui-trv__w { overflow-wrap: anywhere; }
.ui-trv__w:has(> .ui-trv__p) { white-space: normal; }
.ui-trv__p {
  display: inline-block;
  opacity: 0;
  filter: blur(var(--ui-trv-blur));
  transform: translateY(var(--ui-trv-rise));
  will-change: opacity, filter, transform;
}
.ui-trv[data-shown] .ui-trv__p {
  animation: ui-trv-in var(--ui-trv-duration) var(--ui-trv-ease) both;
  animation-delay: calc(var(--ui-trv-delay) + var(--ui-trv-i) * var(--ui-trv-stagger));
}
@keyframes ui-trv-in {
  from {
    opacity: 0;
    filter: blur(var(--ui-trv-blur));
    transform: translateY(var(--ui-trv-rise));
  }
  to {
    opacity: 1;
    filter: blur(0);
    transform: none;
  }
}

/* Reduced motion: the text is simply there */
@media (prefers-reduced-motion: reduce) {
  .ui-trv .ui-trv__p,
  .ui-trv[data-shown] .ui-trv__p {
    opacity: 1;
    filter: none;
    transform: none;
    animation: none;
  }
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html>.
   The text takes its color from the parent, so only the blur softens a touch on dark backgrounds */
:where(.dark, [data-theme="dark"]) .ui-trv {
  --ui-trv-blur: 6px;
}
</style>
