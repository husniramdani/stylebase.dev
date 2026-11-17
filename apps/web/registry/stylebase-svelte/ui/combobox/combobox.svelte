<!--
  Combobox – a searchable select, single or multiple with chips. Svelte 5 with Tailwind classes and lucide icons.
  The root holds the state every part shares (the ComboboxState class below): the value, the typed text, the
  filtered list, the highlight, opening and closing. It follows Base UI's Combobox, which the React version wraps,
  so the parts get the same behaviour and the same role, aria-* and data-* attributes.
  It renders no element of its own, only the hidden input that carries the value in a form.
-->
<script lang="ts" module>
  import { getContext, setContext, untrack, type Snippet } from "svelte";

  export type ComboboxProps = {
    /** The full list. The combobox filters it as the user types and passes the matches to ComboboxList. */
    items?: readonly unknown[];
    /** The chosen value; an array with multiple. Use bind:value for two-way binding. */
    value?: unknown;
    /** The value at first render, when you don't bind value. Use an array with multiple. */
    defaultValue?: unknown;
    /** Runs when the user picks, removes or clears a value */
    onValueChange?: (value: never, details: ComboboxChangeDetails) => void;
    /** Lets the user pick more than one item */
    multiple?: boolean;
    /** The typed text. Use bind:inputValue for two-way binding. */
    inputValue?: string;
    /** The typed text at first render */
    defaultInputValue?: string;
    /** Runs when the typed text changes */
    onInputValueChange?: (value: string, details: ComboboxChangeDetails) => void;
    /** Whether the list is open. Use bind:open for two-way binding. */
    open?: boolean;
    /** Runs when the list opens or closes */
    onOpenChange?: (open: boolean, details: ComboboxChangeDetails) => void;
    /** Your own match rule. Pass null to turn filtering off, for example when the server filters. */
    filter?: ((item: never, query: string) => boolean) | null;
    /** Highlights the first match while the user types, so Enter picks it */
    autoHighlight?: boolean;
    /** Blocks all interaction */
    disabled?: boolean;
    /** The field name used when the form is sent */
    name?: string;
    /** The form must have a value */
    required?: boolean;
    /** The id of the input; generated when not given */
    id?: string;
    /** The text an item shows and filters on; by default its label, value, or the item itself */
    itemToStringLabel?: (item: never) => string;
    /** The string an item sends with a form; by default its value or the item itself */
    itemToStringValue?: (item: never) => string;
    /** When an item counts as chosen; Object.is by default */
    isItemEqualToValue?: (item: never, value: never) => boolean;
    children?: Snippet;
  };

  // ——— the state every part shares ———

  export type ComboboxChangeReason =
    | "input-change"
    | "input-clear"
    | "input-press"
    | "trigger-press"
    | "item-press"
    | "clear-press"
    | "chip-remove-press"
    | "list-navigation"
    | "escape-key"
    | "outside-press"
    | "focus-out"
    | "close-press"
    | "none";

  /** Why a value, the typed text or the open state changed, and the event that did it */
  export type ComboboxChangeDetails = { reason: ComboboxChangeReason; event?: Event };

  /** A group of items, for grouped lists: { value: "Fruits", items: [...] } */
  export type ComboboxGroupItems<Item = unknown> = { value?: unknown; items: readonly Item[] };

  export type ComboboxSide = "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end";
  export type ComboboxAlign = "start" | "center" | "end";

  /** What the Combobox root passes in; value, inputValue and open read and write its $bindable props */
  export type ComboboxOptions = {
    readonly id: string;
    readonly items: readonly unknown[] | undefined;
    readonly multiple: boolean;
    readonly disabled: boolean;
    readonly autoHighlight: boolean;
    readonly filter: ((item: unknown, query: string) => boolean) | null | undefined;
    readonly itemToStringLabel: ((item: unknown) => string) | undefined;
    readonly itemToStringValue: ((item: unknown) => string) | undefined;
    readonly isItemEqualToValue: (item: unknown, value: unknown) => boolean;
    /** inputValue or defaultInputValue was given, so the typed text doesn't follow the value */
    readonly hasInputValue: boolean;
    /** The surrounding Field's label, for aria-labelledby */
    readonly labelId: string | undefined;
    value: unknown;
    inputValue: string;
    open: boolean;
    readonly onValueChange?: (value: never, details: ComboboxChangeDetails) => void;
    readonly onInputValueChange?: (value: string, details: ComboboxChangeDetails) => void;
    readonly onOpenChange?: (open: boolean, details: ComboboxChangeDetails) => void;
  };

  const KEY = Symbol.for("stylebase.combobox");
  const CHIPS = Symbol.for("stylebase.combobox-chips");
  const GROUP = Symbol.for("stylebase.combobox-group");

  /** Each part reads the root's state through this */
  export const useCombobox = () => {
    const state = getContext<ComboboxState | undefined>(KEY);
    if (!state) throw new Error("Combobox parts must be placed inside <Combobox>");
    return state;
  };
  export const setCombobox = (state: ComboboxState) => setContext(KEY, state);

  /** Set by ComboboxChips, so ComboboxChipsInput and ComboboxChip know they are in a chips box */
  export const setInChips = () => setContext(CHIPS, true);
  export const inChips = () => getContext<boolean | undefined>(CHIPS) === true;

  /** ComboboxGroup: the label id for aria-labelledby, and the group's own items for ComboboxCollection */
  export class GroupState {
    labelId = $state<string | undefined>();
    readonly items: () => readonly unknown[] | undefined;
    constructor(items: () => readonly unknown[] | undefined) {
      this.items = items;
    }
  }
  export const setGroup = (group: GroupState) => setContext(GROUP, group);
  export const useGroup = () => getContext<GroupState | undefined>(GROUP);

  /** A ref for ComboboxChips, to pass to ComboboxContent as the anchor: bind:ref={anchor.current} */
  export function useComboboxAnchor() {
    const anchor = $state<{ current: HTMLElement | null }>({ current: null });
    return anchor;
  }

  // The text shown for an item and the string sent with a form, as Base UI derives them
  function serialize(value: unknown) {
    if (value == null) return "";
    if (typeof value === "string") return value;
    try {
      return JSON.stringify(value);
    } catch {
      return String(value);
    }
  }
  export function labelOf(item: unknown, toLabel?: (item: unknown) => string) {
    if (toLabel && item != null) return toLabel(item) ?? "";
    if (item && typeof item === "object") {
      if ("label" in item && item.label != null) return String(item.label);
      if ("value" in item) return String(item.value);
    }
    return serialize(item);
  }
  function valueOf(item: unknown, toValue?: (item: unknown) => string) {
    if (toValue && item != null) return toValue(item) ?? "";
    if (item && typeof item === "object" && "value" in item && "label" in item) return serialize(item.value);
    return serialize(item);
  }

  // Accent- and case-insensitive "contains", the default filter
  const collator = new Intl.Collator(undefined, { usage: "search", sensitivity: "base", ignorePunctuation: true });
  function contains(text: string, query: string) {
    if (!query) return true;
    for (let i = 0; i <= text.length - query.length; i += 1)
      if (collator.compare(text.slice(i, i + query.length), query) === 0) return true;
    return false;
  }

  const isGroup = (item: unknown): item is ComboboxGroupItems =>
    !!item && typeof item === "object" && "items" in item && Array.isArray(item.items);

  // Clipped to 1px, out of the way: the hidden form input and the screen reader Dismiss buttons
  export const hiddenFixed =
    "clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0px; padding: 0px; width: 1px; height: 1px; margin: 0px; position: fixed; top: 0px; left: 0px;";
  export const hiddenAbsolute =
    "clip-path: inset(50%); overflow: hidden; white-space: nowrap; border: 0px; padding: 0px; width: 1px; height: 1px; margin: -1px; position: absolute;";

  const on = (value: boolean) => (value ? "" : undefined);
  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

  export class ComboboxState {
    #o: ComboboxOptions;
    /** The popup is in the DOM: from opening until its exit animation ends */
    mounted = $state(false);
    transitionStatus = $state<"starting" | "ending" | undefined>();
    /** The highlighted item's index in the rendered list */
    activeIndex = $state<number | null>(null);
    /** The user typed since the list opened, so the list filters even on the selected item's text */
    queryChangedAfterOpen = $state(false);
    /** The query frozen while the list closes, so it doesn't jump back to every item mid-animation */
    closeQuery = $state<string | null>(null);
    /** The side and alignment the positioner settled on */
    side = $state<"top" | "bottom" | "left" | "right">("bottom");
    align = $state<ComboboxAlign>("start");

    inputEl = $state<HTMLInputElement | null>(null);
    inputGroupEl = $state<HTMLElement | null>(null);
    triggerEl = $state<HTMLElement | null>(null);
    clearEl = $state<HTMLElement | null>(null);
    chipsEl = $state<HTMLElement | null>(null);
    positionerEl = $state<HTMLElement | null>(null);
    popupEl = $state<HTMLElement | null>(null);
    listId = $state<string | undefined>();
    startDismissEl = $state<HTMLElement | null>(null);
    endDismissEl = $state<HTMLElement | null>(null);
    /** Rendered items and chips in DOM order */
    options = $state<{ el: HTMLElement; value: unknown }[]>([]);
    chips = $state<HTMLElement[]>([]);

    #hadInputClear = false;
    #openEvent: string | null = null;
    #pointer = false;

    constructor(options: ComboboxOptions) {
      this.#o = options;
    }

    get id() {
      return this.#o.id;
    }
    get open() {
      return this.#o.open;
    }
    get multiple() {
      return this.#o.multiple;
    }
    get disabled() {
      return this.#o.disabled;
    }
    get value() {
      return this.#o.value;
    }
    get inputValue() {
      return this.#o.inputValue;
    }
    get values() {
      return (Array.isArray(this.#o.value) ? this.#o.value : []) as unknown[];
    }
    get hasItems() {
      return this.#o.items !== undefined;
    }

    label = (item: unknown) => labelOf(item, this.#o.itemToStringLabel);
    isSelected = (item: unknown) => {
      const equal = (value: unknown) =>
        item == null || value == null ? Object.is(item, value) : this.#o.isItemEqualToValue(item, value);
      return this.multiple ? this.values.some(equal) : equal(this.value);
    };

    hasSelectedValue = $derived(this.multiple ? this.values.length > 0 : this.value != null);
    selectedLabel = $derived(this.multiple ? "" : this.label(this.value));
    query = $derived(!this.open && this.closeQuery !== null ? this.closeQuery : String(this.inputValue).trim());
    // While the input still shows the chosen item's text, the list shows every item
    #bypass = $derived(
      !this.multiple &&
        !this.queryChangedAfterOpen &&
        this.query !== "" &&
        this.selectedLabel.length === this.query.length &&
        contains(this.selectedLabel, this.query)
    );
    filterQuery = $derived(this.#bypass ? "" : this.query);
    filteredItems = $derived.by(() => {
      const items = this.#o.items;
      if (!items) return [] as unknown[];
      const query = this.filterQuery;
      const filter = this.#o.filter;
      const match =
        filter === null ? () => true : filter ? (item: unknown) => filter(item, query) : (item: unknown) => item != null && contains(this.label(item), query);
      if (items.some(isGroup))
        return (items as ComboboxGroupItems[])
          .map((group) => ({ ...group, items: query === "" ? group.items : group.items.filter(match) }))
          .filter((group) => group.items.length > 0) as unknown[];
      return query === "" ? [...items] : items.filter(match);
    });
    /** The visible items flattened across groups, in list order */
    visibleValues = $derived(
      this.hasItems
        ? this.filteredItems.flatMap((item) => (isGroup(item) ? item.items : [item]))
        : this.options.map((option) => option.value)
    );
    listEmpty = $derived(this.hasItems ? this.filteredItems.length === 0 : this.options.length === 0);
    /** The first selected item in list order: where the highlight starts when the list opens */
    selectedIndex = $derived.by(() => {
      const index = this.visibleValues.findIndex((item) => item !== undefined && this.isSelected(item));
      return index === -1 ? null : index;
    });
    popupSide = $derived(this.mounted && this.positionerEl ? this.side : null);
    activeId = $derived(this.open && this.activeIndex != null ? `${this.id}-${this.activeIndex}` : undefined);
    /** The form value: the item's string value, or "" with multiple (each value gets its own hidden input) */
    formValue = $derived.by(() => (this.multiple ? "" : valueOf(this.value, this.#o.itemToStringValue)));
    formValues = $derived.by(() => this.values.map((value) => valueOf(value, this.#o.itemToStringValue)));

    /** data-popup-open, data-pressed, data-popup-side, data-list-empty and data-placeholder, shared by the input box, input and trigger */
    triggerData = $derived({
      "data-popup-open": on(this.open),
      "data-pressed": on(this.open),
      "data-popup-side": this.popupSide ?? undefined,
      "data-list-empty": on(this.listEmpty),
    });

    // ——— changes ———

    setOpen(next: boolean, details: ComboboxChangeDetails) {
      if (this.#o.open === next) return;
      this.#o.onOpenChange?.(next, details);
      if (next && this.closeQuery !== null) {
        // Reopened while closing: a query left from the last time no longer counts as typed
        if (details.reason !== "input-change" && (this.inputValue === "" || this.inputValue === this.selectedLabel))
          this.queryChangedAfterOpen = false;
        this.closeQuery = null;
      }
      if (!next && this.queryChangedAfterOpen) {
        // Freeze the filter while the list animates out
        this.closeQuery = this.query;
        if (!this.multiple && this.query === "") this.queryChangedAfterOpen = false;
        if (this.multiple) this.setInputValue("", { reason: "input-clear", event: details.event });
      }
      if (next) this.#openEvent = details.event?.type ?? null;
      this.#o.open = next;
      if (next) this.#highlightOnOpen(details);
    }

    // The selected item lights up when the list opens; ArrowDown/ArrowUp on a list with no selection light the first or last item
    #highlightOnOpen(details: ComboboxChangeDetails) {
      if (this.queryChangedAfterOpen) return;
      if (this.selectedIndex != null) this.activeIndex = this.selectedIndex;
      else if (details.event instanceof KeyboardEvent && details.event.key === "ArrowDown") this.activeIndex = this.#firstIndex();
      else if (details.event instanceof KeyboardEvent && details.event.key === "ArrowUp") this.activeIndex = this.#lastIndex();
    }

    #firstIndex() {
      return this.visibleValues.length ? 0 : null;
    }
    #lastIndex() {
      return this.visibleValues.length ? this.visibleValues.length - 1 : null;
    }

    setInputValue(next: string, details: ComboboxChangeDetails) {
      this.#o.onInputValueChange?.(next, details);
      this.#hadInputClear = details.reason === "input-clear";
      if (details.reason === "input-change") {
        if (this.#o.open && this.closeQuery !== null) this.closeQuery = null;
        const hasQuery = next.trim() !== "";
        if (hasQuery) this.queryChangedAfterOpen = true;
        // A new query starts the list from the top
        if (this.listEl()) this.listEl()!.scrollTop = 0;
        this.#o.inputValue = next;
        return;
      }
      this.#o.inputValue = next;
    }

    setValue(next: unknown, details: ComboboxChangeDetails) {
      this.#o.onValueChange?.(next as never, details);
      this.#o.value = next;
      // The input shows the chosen item's text
      if (!this.multiple) this.setInputValue(this.label(next), details);
    }

    /** The value changed from outside (bind:value): the input follows it */
    syncInputToValue() {
      if (!this.multiple && !this.#o.hasInputValue && this.inputValue !== this.selectedLabel)
        this.setInputValue(this.selectedLabel, { reason: "none" });
    }

    select(item: unknown, event: Event) {
      const details: ComboboxChangeDetails = { reason: "item-press", event };
      if (this.multiple) {
        const selected = this.isSelected(item);
        const equal = (value: unknown) => (item == null || value == null ? Object.is(item, value) : this.#o.isItemEqualToValue(item, value));
        this.setValue(selected ? this.values.filter((value) => !equal(value)) : [...this.values, item], details);
        // Picking from a filtered list closes it, so the next pick starts from the full list
        if (this.inputEl && this.inputEl.value.trim() !== "") this.setOpen(false, details);
      } else {
        this.setValue(item, details);
        this.setOpen(false, details);
      }
    }

    clear(event: Event) {
      this.setInputValue("", { reason: "clear-press", event });
      this.setValue(this.multiple ? [] : null, { reason: "clear-press", event });
      this.activeIndex = null;
      this.inputEl?.focus();
    }

    removeChip(index: number, event: Event, reason: ComboboxChangeReason = "chip-remove-press") {
      const removed = this.values[index];
      if (this.activeIndex != null && this.visibleValues.indexOf(removed) === this.activeIndex) this.activeIndex = null;
      this.setValue(
        this.values.filter((_, i) => i !== index),
        { reason, event }
      );
    }

    /** Runs once the list has animated out and left the DOM */
    afterClose() {
      this.queryChangedAfterOpen = false;
      this.closeQuery = null;
      this.activeIndex = null;
      // multiple: a filter typed without picking is cleared, so the next open starts fresh
      if (this.multiple && this.inputEl && this.inputEl.value !== "" && !this.#hadInputClear)
        this.setInputValue("", { reason: "input-clear" });
      // single: the input goes back to the chosen item's text
      if (!this.multiple && this.inputEl && this.inputEl.value !== this.selectedLabel)
        this.setInputValue(this.selectedLabel, { reason: this.selectedLabel === "" ? "input-clear" : "none" });
    }

    listEl = () => (this.listId ? document.getElementById(this.listId) : null);

    // ——— the open/close transition: data-starting-style for a frame, then data-ending-style until the exit animation ends ———

    async transition(open: boolean) {
      if (open) {
        this.mounted = true;
        this.transitionStatus = "starting";
        await nextFrame();
        if (this.#o.open) this.transitionStatus = undefined;
        return;
      }
      if (!this.mounted) return;
      this.transitionStatus = "ending";
      await nextFrame();
      await Promise.allSettled((this.popupEl?.getAnimations() ?? []).map((animation) => animation.finished));
      if (this.#o.open) return;
      this.mounted = false;
      this.transitionStatus = undefined;
      this.afterClose();
    }

    // ——— the item list ———

    // untracked, so the registering effect doesn't rerun on the list it writes
    register(el: HTMLElement, value: unknown) {
      untrack(() => {
        const next = [...this.options.filter((option) => option.el !== el), { el, value }];
        next.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        this.options = next;
      });
      return () => untrack(() => (this.options = this.options.filter((option) => option.el !== el)));
    }
    indexOf = (el: HTMLElement | null) => (el ? this.options.findIndex((option) => option.el === el) : -1);

    registerChip(el: HTMLElement) {
      untrack(() => {
        const next = [...this.chips.filter((chip) => chip !== el), el];
        next.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
        this.chips = next;
      });
      return () => untrack(() => (this.chips = this.chips.filter((chip) => chip !== el)));
    }

    highlight(index: number | null, keyboard: boolean) {
      this.activeIndex = index;
      if (keyboard && index != null) this.options[index]?.el.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    }

    // Hovering an item highlights it; leaving it clears the highlight
    itemPointerMove(el: HTMLElement) {
      this.#pointer = true;
      const index = this.indexOf(el);
      if (index !== -1 && index !== this.activeIndex) this.activeIndex = index;
    }
    itemPointerLeave() {
      if (this.#pointer) this.activeIndex = null;
    }

    // ——— the input ———

    /** Pressing the input box or chips box (outside a button) focuses the input and opens the list */
    pressBox = (event: MouseEvent, ignore?: (target: Element) => boolean) => {
      const target = event.target as Element | null;
      const interactive = 'button,a[href],[role="button"],select,[tabindex]:not([tabindex="-1"]),input,textarea,[contenteditable]';
      if (target && target !== event.currentTarget && (ignore?.(target) || target.closest(interactive))) return;
      event.preventDefault();
      if (this.disabled) return;
      this.inputEl?.focus();
      this.setOpen(true, { reason: "input-press", event });
    };

    inputMouseDown(event: MouseEvent, disabled: boolean) {
      if (disabled || event.button !== 0) return;
      this.setOpen(true, { reason: "input-press", event });
    }

    onInput(event: Event & { currentTarget: HTMLInputElement }, disabled: boolean) {
      const value = event.currentTarget.value;
      const typed = (event as unknown as InputEvent).inputType !== undefined && (event as unknown as InputEvent).inputType !== "insertReplacementText";
      this.setInputValue(value, { reason: "input-change", event });
      if (value === "" && !this.multiple) this.setValue(null, { reason: "input-clear", event });
      if (!disabled && value.trim() && typed) this.setOpen(true, { reason: "input-change", event });
      // Typing clears the highlight, or with autoHighlight puts it on the first match
      if (this.#o.open) this.activeIndex = this.#o.autoHighlight && value.trim() ? this.#firstIndex() : null;
    }

    onKeyDown(event: KeyboardEvent & { currentTarget: HTMLInputElement }, disabled: boolean, chips: boolean) {
      if (event.ctrlKey || event.shiftKey || event.altKey || event.metaKey || disabled) return;
      const input = event.currentTarget;
      this.#pointer = false;
      if (!this.mounted && event.key === "Escape") {
        // Esc on a closed list clears the value
        const wasClear = this.multiple ? this.values.length === 0 : this.value === null;
        this.setInputValue("", { reason: "escape-key", event });
        this.setValue(this.multiple ? [] : null, { reason: "escape-key", event });
        if (!wasClear) event.stopPropagation();
        return;
      }
      if (chips && event.key === "Backspace" && input.value === "" && this.values.length > 0) {
        // Backspace in an empty chips input removes the last chip
        this.activeIndex = null;
        this.removeChip(this.chips.length > 0 ? this.chips.length - 1 : this.values.length - 1, event, "none");
        return;
      }
      if (chips && event.key === "ArrowLeft" && (input.selectionStart ?? 0) === 0 && this.values.length > 0) {
        // ArrowLeft at the start of the chips input moves to the last chip
        event.preventDefault();
        this.chips[this.chips.length - 1]?.focus();
        return;
      }
      if (event.isComposing) return;
      if (event.key === "Enter" && this.#o.open) {
        if (this.activeIndex === null) {
          // Nothing highlighted: close, and let a form submit
          this.setOpen(false, { reason: "none", event });
          return;
        }
        event.preventDefault();
        event.stopPropagation();
        this.options[this.activeIndex]?.el.click();
        return;
      }
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (!this.#o.open) {
          this.setOpen(true, { reason: "list-navigation", event });
          return;
        }
        // Moving past either end returns to the input (no highlight), then wraps
        const last = this.visibleValues.length - 1;
        if (last < 0) return;
        const current = this.activeIndex;
        const next =
          event.key === "ArrowDown"
            ? current === null ? 0 : current >= last ? (this.#o.autoHighlight ? 0 : null) : current + 1
            : current === null ? last : current <= 0 ? (this.#o.autoHighlight ? last : null) : current - 1;
        this.highlight(next, true);
      }
    }

    onBlur(event: FocusEvent) {
      // Focus left for something outside the combobox: close
      const to = event.relatedTarget as Node | null;
      if (!this.#o.open || !to) return;
      const inside = [this.positionerEl, this.inputGroupEl, this.chipsEl, this.startDismissEl, this.endDismissEl].some((el) => el?.contains(to));
      if (!inside) this.setOpen(false, { reason: "focus-out", event });
    }

    // ——— the trigger ———

    triggerMouseDown(event: MouseEvent, disabled: boolean) {
      if (disabled || this.disabled) return;
      this.inputEl?.focus();
      event.preventDefault();
      // A press toggles the list it opened; a list opened by typing or the keyboard stays open
      if (!this.#o.open) this.setOpen(true, { reason: "trigger-press", event });
      else if (this.#openEvent === "mousedown") this.setOpen(false, { reason: "trigger-press", event });
    }

    triggerKeyDown(event: KeyboardEvent) {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      event.stopPropagation();
      this.setOpen(true, { reason: "list-navigation", event });
      this.inputEl?.focus();
    }

    // ——— while open: Esc and outside presses close, and everything outside is hidden from assistive tech ———

    listenWhileOpen() {
      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key !== "Escape" || !this.#o.open) return;
        event.stopPropagation();
        this.setOpen(false, { reason: "escape-key", event });
      };
      const onPointerDown = (event: PointerEvent) => {
        const target = event.target as Node;
        const inside = [this.positionerEl, this.inputEl, this.triggerEl, this.clearEl, this.chipsEl, this.inputGroupEl, this.startDismissEl].some((el) => el?.contains(target));
        if (!inside) this.setOpen(false, { reason: "outside-press", event });
      };
      document.addEventListener("keydown", onKeyDown);
      document.addEventListener("pointerdown", onPointerDown, true);
      return () => {
        document.removeEventListener("keydown", onKeyDown);
        document.removeEventListener("pointerdown", onPointerDown, true);
      };
    }

    hideOthers() {
      const body = document.body;
      const keep = [this.positionerEl, this.inputEl, this.startDismissEl, this.endDismissEl, ...body.querySelectorAll("[aria-live]")].filter(
        (el): el is HTMLElement => !!el && body.contains(el)
      );
      const restore: (() => void)[] = [];
      // aria-hidden on everything outside the input, the list and live regions
      for (const node of outside(body, keep)) {
        const attr = node.getAttribute("aria-hidden");
        if (attr !== null && attr !== "false") continue;
        node.setAttribute("aria-hidden", "true");
        restore.push(() => node.removeAttribute("aria-hidden"));
      }
      // data-base-ui-inert on everything outside the list
      if (this.positionerEl)
        for (const node of outside(body, [this.positionerEl])) {
          if (node.hasAttribute("data-base-ui-inert")) continue;
          node.setAttribute("data-base-ui-inert", "");
          restore.push(() => node.removeAttribute("data-base-ui-inert"));
        }
      return () => restore.forEach((undo) => undo());
    }

    // ——— attributes ———

    inputAttrs(disabled: boolean) {
      return {
        autocomplete: "off" as const,
        spellcheck: "false" as const,
        autocorrect: "off" as const,
        autocapitalize: "none" as const,
        role: "combobox",
        "aria-expanded": (this.#o.open ? "true" : "false") as "true" | "false",
        "aria-haspopup": "listbox" as const,
        "aria-autocomplete": "list" as const,
        "aria-controls": this.#o.open ? this.listId : undefined,
        "aria-activedescendant": this.activeId,
        "aria-labelledby": this.#o.labelId,
        id: this.#o.id,
        disabled,
        "data-disabled": on(disabled),
        ...this.triggerData,
      };
    }
  }

  /** Elements outside the kept ones: the siblings along each kept element's path up to body */
  function outside(body: HTMLElement, keep: Element[]) {
    // eslint-disable-next-line svelte/prefer-svelte-reactivity -- a local lookup, not state
    const path = new Set<Element>();
    for (const el of keep) for (let node: Element | null = el; node && !path.has(node); node = node.parentElement) path.add(node);
    const stop = keep;
    const found: Element[] = [];
    const walk = (parent: Element) => {
      if (stop.includes(parent)) return;
      for (const node of parent.children) {
        if (node.localName === "script") continue;
        if (path.has(node)) walk(node);
        else found.push(node);
      }
    };
    walk(body);
    return found;
  }
</script>

<script lang="ts">

  let {
    items,
    value = $bindable(),
    defaultValue,
    onValueChange,
    multiple = false,
    inputValue = $bindable(),
    defaultInputValue,
    onInputValueChange,
    open = $bindable(false),
    onOpenChange,
    filter,
    autoHighlight = false,
    disabled = false,
    name,
    required = false,
    id: idProp,
    itemToStringLabel,
    itemToStringValue,
    isItemEqualToValue = Object.is,
    children,
  }: ComboboxProps = $props();

  // Inside a Field (the same context Input uses), the input takes the field's control id, label, name and disabled
  const field = getContext<{ controlId: string; labelId?: string; name?: string; disabled?: boolean } | undefined>(
    Symbol.for("stylebase.field")
  );
  const uid = $props.id();
  const id = $derived(idProp ?? field?.controlId ?? `base-ui-${uid}`);
  const isDisabled = $derived(disabled || !!field?.disabled);
  const fieldName = $derived(field?.name ?? name);

  const hasInputValue = untrack(() => inputValue !== undefined || defaultInputValue !== undefined);
  if (value === undefined) value = untrack(() => defaultValue ?? (multiple ? [] : null));
  // Without its own text, a single combobox starts out showing the chosen item's text
  if (inputValue === undefined) inputValue = untrack(() => defaultInputValue ?? "");

  const combobox = new ComboboxState({
    get id() {
      return id;
    },
    get items() {
      return items;
    },
    get multiple() {
      return multiple;
    },
    get disabled() {
      return isDisabled;
    },
    get autoHighlight() {
      return autoHighlight;
    },
    get filter() {
      return filter as ((item: unknown, query: string) => boolean) | null | undefined;
    },
    get itemToStringLabel() {
      return itemToStringLabel as ((item: unknown) => string) | undefined;
    },
    get itemToStringValue() {
      return itemToStringValue as ((item: unknown) => string) | undefined;
    },
    get isItemEqualToValue() {
      return isItemEqualToValue as (item: unknown, value: unknown) => boolean;
    },
    hasInputValue,
    get labelId() {
      return field?.labelId;
    },
    get value() {
      return value;
    },
    set value(next) {
      value = next;
    },
    get inputValue() {
      return inputValue ?? "";
    },
    set inputValue(next) {
      inputValue = next;
    },
    get open() {
      return open;
    },
    set open(next) {
      open = next;
    },
    onValueChange: (next, details) => onValueChange?.(next, details),
    onInputValueChange: (next, details) => onInputValueChange?.(next, details),
    onOpenChange: (next, details) => onOpenChange?.(next, details),
  });
  setCombobox(combobox);

  if (untrack(() => !multiple) && !hasInputValue) inputValue = untrack(() => combobox.selectedLabel);

  // The input follows a value set from outside, e.g. through bind:value
  let lastValue = untrack(() => value);
  $effect.pre(() => {
    if (value === lastValue) return;
    lastValue = value;
    untrack(() => combobox.syncInputToValue());
  });

  // Mount the list on open; keep it until its exit animation ends on close
  $effect(() => {
    const isOpen = open;
    untrack(() => combobox.transition(isOpen));
  });

  // While open: Esc and outside presses close it
  $effect(() => {
    if (open) return untrack(() => combobox.listenWhileOpen());
  });

  // While open and placed, everything outside the input and the list is hidden from assistive tech
  $effect(() => {
    if (open && combobox.positionerEl && combobox.inputEl) return untrack(() => combobox.hideOthers());
  });

  // A disabled combobox closes
  $effect(() => {
    if (isDisabled && untrack(() => open)) untrack(() => combobox.setOpen(false, { reason: "none" }));
  });

  // multiple: no name on the main hidden input; each value gets its own
  const hiddenName = $derived(multiple ? undefined : fieldName);
</script>

{@render children?.()}
<input
  id={hiddenName == null ? `${id}-hidden-input` : undefined}
  name={hiddenName}
  disabled={isDisabled}
  required={required && !(multiple && combobox.values.length > 0)}
  value={combobox.formValue}
  defaultValue={combobox.formValue}
  style={hiddenName ? hiddenAbsolute : hiddenFixed}
  tabindex={-1}
  aria-hidden="true"
  onfocus={() => combobox.inputEl?.focus()}
/>
{#if multiple && fieldName}
  {#each combobox.formValues as formValue (formValue)}
    <input type="hidden" name={fieldName} value={formValue} disabled={isDisabled} />
  {/each}
{/if}
