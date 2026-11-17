<!--
  Region menu of DACH Region: a pill that morphs open into a listbox.
  Used by region-dach.svelte; its styles live in the <style> block there.
-->
<script lang="ts">
  import type { Region } from "./region-dach.svelte";
  import { Listbox, ListboxItem } from "@ui-sdk/svelte/listbox";
  import type { ListHighlightDetails } from "@ui-sdk/core/listbox";

  /** UI SDK's props for a part without its data-* attributes, which Stylebase doesn't use (symbol keys, its
   * attachments, stay) */
  const bare = <T extends object>(props: T): T => {
    const out: Record<PropertyKey, unknown> = {};
    for (const key of Reflect.ownKeys(props))
      if (typeof key !== "string" || !key.startsWith("data-")) out[key] = (props as Record<PropertyKey, unknown>)[key];
    return out as T;
  };

  type Props = {
    value: Region;
    options: { value: Region; name: string }[];
    onChange: (region: Region) => void;
  };

  let { value, options, onChange }: Props = $props();

  const uid = $props.id();
  const id = "ui-rd-menu" + uid.replace(/[^a-zA-Z0-9_-]/g, "");
  let trigger: HTMLButtonElement | null = $state(null);
  let panel: HTMLDivElement | null = $state(null);
  const rows: (HTMLDivElement | null)[] = [];
  /** Keeps element i of a list, like bind:this on a plain array, without Svelte's dev warning about it */
  function ref<T extends Element>(list: (T | null)[], i: number) {
    return (el: T) => {
      list[i] = el;
      return () => {
        if (list[i] === el) list[i] = null;
      };
    };
  }
  let open = $state(false);
  let active = $state(0);
  let from = $state({ w: 0, h: 0 });
  let fill = $state({ y: 0, h: 0, glide: false });
  // The fill only shows while the pointer is over a row (or the keyboard moves through the list)
  let shown = $state(false);
  let wasShown = false;
  const selected = $derived(
    Math.max(
      0,
      options.findIndex((o) => o.value === value),
    ),
  );

  // The closed menu is a trigger-sized pill in its top-left corner; opening morphs it to the full panel
  $effect(() => {
    void value;
    void open;
    const t = trigger;
    if (t) from = { w: t.offsetWidth, h: t.offsetHeight };
  });

  const show = () => {
    active = selected;
    shown = false;
    open = true;
  };
  const close = (refocus: boolean) => {
    open = false;
    if (refocus) trigger?.focus();
  };
  const pick = (i: number) => {
    onChange(options[i].value);
    close(true);
  };

  // Focusing the list makes UI SDK highlight the chosen region
  $effect(() => {
    if (open) panel?.focus({ preventScroll: true });
  });

  // One fill glides between rows; when it first appears it fades in on the spot
  $effect(() => {
    void open;
    const now = shown;
    const row = rows[active];
    if (row)
      fill = {
        y: row.offsetTop,
        h: row.offsetHeight,
        glide: wasShown && now,
      };
    wasShown = now;
  });

  // Click outside closes
  $effect(() => {
    if (!open) return;
    const away = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panel?.contains(target) || trigger?.contains(target)) return;
      close(false);
    };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  });

  // UI SDK's listbox moves the highlight (arrows, Home, End, typing, the pointer); these keys stay the menu's,
  // and run first
  const onKeyDown = (event: KeyboardEvent, own: unknown) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      pick(active);
    } else if (event.key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (event.key === "Tab") {
      close(false);
    }
    if (!event.defaultPrevented && typeof own === "function") own(event);
  };

  // A key or the pointer shows the fill; the highlight that comes with opening doesn't
  const onHighlight = (next: unknown, details: ListHighlightDetails) => {
    if (next === null || details.index < 0) return;
    active = details.index;
    if (details.event) shown = true;
  };
</script>

<div class="ui-rd-switch"
  ><button
    bind:this={trigger}
    type="button"
    class="ui-rd-trigger"
    aria-haspopup="listbox"
    aria-expanded={open}
    aria-controls={`${id}-list`}
    aria-label={`Region: ${options[selected].name}`}
    onclick={() => (open ? close(false) : show())}
    onkeydown={(event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        show();
      }
    }}
    ><span>{options[selected].name}</span><svg class="ui-rd-chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true"
      ><path
        d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9"
        class="ui-rd-chevron-ink"
        stroke="#737373"
        stroke-width="1.5"
        stroke-linecap="round"
        stroke-linejoin="round"
      /></svg
    ></button
  ><div class="ui-rd-menu" data-open={open} style:--from-w={`${from.w}px`} style:--from-h={`${from.h}px`} inert={!open}
    ><!-- Bound, not passed one way, so UI SDK reads the chosen region back (see the Dropdown Menu) --><Listbox
      bind:value={() => value, () => {}}
      virtualFocus
      activation="manual"
      loop={false}
      aria-label="Select a region"
      {onHighlight}
      onpointerleave={() => (shown = false)}
      >{#snippet render({ props: part })}<div
          {...bare(part)}
          bind:this={panel}
          id={`${id}-list`}
          class="ui-rd-panel"
          tabindex="-1"
          aria-orientation={undefined}
          onkeydown={(e) => onKeyDown(e, part.onkeydown)}
          ><span
            class="ui-rd-fill"
            aria-hidden="true"
            data-glide={fill.glide}
            style:transform={`translateY(${fill.y}px)`}
            style:height={`${fill.h}px`}
            style:opacity={shown ? 1 : 0}
          ></span
          >{#each options as o, i (o.value)}<ListboxItem value={o.value} label={o.name} onclick={() => pick(i)}
              >{#snippet render({ props: row })}<div {...bare(row)} {@attach ref(rows, i)} id={`${id}-${i}`} class="ui-rd-option"
                  ><span class="ui-rd-option-name">{o.name}</span><span class="ui-rd-check" aria-hidden="true"
                    ><svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      stroke-width={1.75}
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      aria-hidden="true"><path d="M5 14L8.5 17.5L19 6.5" /></svg
                    ></span
                  ></div
                >{/snippet}</ListboxItem
            >{/each}</div
        >{/snippet}</Listbox
        ></div
  ></div>
