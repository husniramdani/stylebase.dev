<!--
  Text Reveal – a text effect, in a single self-contained Svelte 5 component.
  When the text scrolls into view it arrives piece by piece – word by word or letter by letter –
  each piece fading in out of a soft blur while it rises a little, one after another.
  Screen readers get the whole sentence at once; the moving pieces are hidden from them.
  Font, size and color come from the parent. The styles live in the style block below.
-->
<script lang="ts" module>
  export type TextRevealProps = {
    /** The text to reveal */
    text: string;
    /** Reveal word by word or letter by letter */
    by?: "word" | "char";
    /** Time between two pieces, in ms */
    stagger?: number;
    /** Wait before the first piece, in ms */
    delay?: number;
    /** Time each piece takes to arrive, in ms */
    duration?: number;
    /** Element to render */
    as?: "p" | "h1" | "h2" | "h3" | "span";
    /** Reveal only the first time; otherwise it plays again each time it enters the view */
    once?: boolean;
    class?: string;
  };

  /** Letters as people see them – a family emoji or a Thai syllable with its marks stays one piece */
  const segmenter =
    typeof Intl !== "undefined" && "Segmenter" in Intl ? new Intl.Segmenter(undefined, { granularity: "grapheme" }) : null;
  const graphemes = (s: string) => (segmenter ? Array.from(segmenter.segment(s), (x) => x.segment) : Array.from(s));

  type Part = string | { word: string; i: number } | { chars: { ch: string; i: number }[] };
</script>

<script lang="ts">
  let {
    text,
    by = "word",
    stagger = 40,
    delay = 0,
    duration = 700,
    as: tag = "p",
    once = true,
    class: className,
  }: TextRevealProps = $props();

  let ref: HTMLElement | null = $state(null);
  let shown = $state(false);

  $effect(() => {
    const el = ref;
    const only = once;
    if (!el || typeof IntersectionObserver === "undefined") {
      shown = true;
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            shown = true;
            if (only) io.disconnect();
          } else if (!only) {
            shown = false;
          }
        }
      },
      // From the first visible pixel – a long paragraph taller than the screen would never reach 30%
      { threshold: 0 }
    );
    io.observe(el);
    return () => io.disconnect();
  });

  // Words and the whitespace between them; whitespace stays plain text so lines wrap normally
  const parts = $derived.by(() => {
    let i = 0;
    const list: Part[] = [];
    for (const part of text.split(/(\s+)/)) {
      if (part === "") continue;
      if (/^\s+$/.test(part)) list.push(part);
      else if (by === "word") list.push({ word: part, i: i++ });
      // Letter by letter: the letters of a word sit in one unbreakable group
      else list.push({ chars: graphemes(part).map((ch) => ({ ch, i: i++ })) });
    }
    return list;
  });
</script>

<svelte:element
  this={tag}
  bind:this={ref}
  class={["ui-trv", className]}
  data-shown={shown ? "" : undefined}
  style:--ui-trv-stagger="{stagger}ms"
  style:--ui-trv-delay="{delay}ms"
  style:--ui-trv-duration="{duration}ms"
  ><span class="ui-trv__sr">{text}</span><span aria-hidden="true"
    >{#each parts as part, k (k)}{#if typeof part === "string"}{part}{:else if "word" in part}<span
          class="ui-trv__p"
          style:--ui-trv-i={part.i}>{part.word}</span
        >{:else}<span class="ui-trv__w"
          >{#each part.chars as c, n (n)}<span class="ui-trv__p" style:--ui-trv-i={c.i}>{c.ch}</span>{/each}</span
        >{/if}{/each}</span
  ></svelte:element
>

<style>:global {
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
}</style>
