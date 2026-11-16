<!--
  Combobox – a searchable select, single or multiple with chips. Svelte 5 on @ui-sdk/svelte, with Tailwind classes
  and lucide icons. UI SDK owns the behaviour (filtering, highlight, keyboard, popup, ARIA, form value); these parts
  keep Stylebase's names and props and add its styles, and behave as the React version does: opening highlights the
  chosen item, and Escape on a closed list clears the value. It renders no element of its own.
-->
<script lang="ts" module>
  import { getContext, setContext, type Snippet } from "svelte";
  import type { ListData, ListItem } from "@ui-sdk/svelte/combobox";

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
    /** When an item counts as chosen; by default the items' form strings match */
    isItemEqualToValue?: (item: never, value: never) => boolean;
    children?: Snippet;
  };

  /** Why a value, the typed text or the open state changed, and the event that did it */
  export type ComboboxChangeDetails = { reason: string; event?: Event };

  /** A group of items, for grouped lists: { value: "Fruits", items: [...] } */
  export type ComboboxGroupItems<Item = unknown> = { value?: unknown; items: readonly Item[] };

  export type ComboboxSide = "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end";
  export type ComboboxAlign = "start" | "center" | "end";

  /** What the parts share besides UI SDK's own state */
  export type ComboboxContext = {
    readonly id: string | undefined;
    readonly labelId: string | undefined;
    readonly label: (item: unknown) => string;
    /** The input's box, which the list lines up with */
    groupEl: HTMLElement | null;
    /** ComboboxInput's disabled prop, which disables the whole combobox */
    inputDisabled: boolean;
    /** Clears the value on Escape while the list is closed, as Base UI's did */
    clearOnEscape: (event: KeyboardEvent) => void;
  };

  const KEY = Symbol.for("stylebase.combobox");
  const GROUP = Symbol.for("stylebase.combobox-group");

  export const useCombobox = () => {
    const context = getContext<ComboboxContext | undefined>(KEY);
    if (!context) throw new Error("Combobox parts must be placed inside <Combobox>");
    return context;
  };

  /** ComboboxGroup's own (filtered) items, for ComboboxCollection inside it */
  export const setGroup = (items: () => readonly unknown[] | undefined) => setContext(GROUP, items);
  export const useGroup = () => getContext<(() => readonly unknown[] | undefined) | undefined>(GROUP);

  /** A ref for ComboboxChips, to pass to ComboboxContent as the anchor: bind:ref={anchor.current} */
  export function useComboboxAnchor() {
    const anchor = $state<{ current: HTMLElement | null }>({ current: null });
    return anchor;
  }

  // The text shown for an item, as Base UI derives it, so every framework shows the same label
  export function labelOf(item: unknown, toLabel?: (item: unknown) => string) {
    if (toLabel && item != null) return toLabel(item) ?? "";
    if (item && typeof item === "object") {
      if ("label" in item && item.label != null) return String(item.label);
      if ("value" in item) return String(item.value);
    }
    if (item == null) return "";
    if (typeof item === "string") return item;
    try {
      return JSON.stringify(item);
    } catch {
      return String(item);
    }
  }

  const isGroup = (item: unknown): item is ComboboxGroupItems =>
    !!item && typeof item === "object" && "items" in item && Array.isArray(item.items);

  /** A UI SDK group that remembers the Stylebase group it came from */
  export type DataGroup = { type: "group"; label?: string; items: ListItem<unknown>[]; source: ComboboxGroupItems };

  // Each item becomes UI SDK data whose value is the item itself, so the parts and callbacks see what was passed in
  function toData(items: readonly unknown[], label: (item: unknown) => string): ListData<unknown> {
    return items.map((item) =>
      isGroup(item)
        ? ({
            type: "group",
            label: item.value == null ? undefined : String(item.value),
            items: item.items.map((child) => ({ value: child, label: label(child) })),
            source: item,
          } satisfies DataGroup)
        : { value: item, label: label(item) }
    ) as ListData<unknown>;
  }
</script>

<script lang="ts">
  import { Combobox, createComboboxController } from "@ui-sdk/svelte/combobox";

  let {
    items,
    value = $bindable(),
    defaultValue,
    onValueChange,
    multiple = false,
    inputValue = $bindable(),
    defaultInputValue,
    onInputValueChange,
    open = $bindable(),
    onOpenChange,
    filter,
    autoHighlight = false,
    disabled = false,
    name,
    required = false,
    id,
    itemToStringLabel,
    itemToStringValue,
    isItemEqualToValue,
    children,
  }: ComboboxProps = $props();

  // Inside a Stylebase Field, the input takes the field's control id, label, name and disabled
  const field = getContext<{ controlId: string; labelId?: string; name?: string; disabled?: boolean } | undefined>(
    Symbol.for("stylebase.field")
  );

  const label = (item: unknown) => labelOf(item, itemToStringLabel as ((item: unknown) => string) | undefined);
  const data = $derived(items && toData(items, label));

  const controller = createComboboxController<unknown, boolean>();
  let groupEl = $state<HTMLElement | null>(null);
  let inputDisabled = $state(false);
  setContext<ComboboxContext>(KEY, {
    get id() {
      return id ?? field?.controlId;
    },
    get labelId() {
      return field?.labelId;
    },
    label,
    get groupEl() {
      return groupEl;
    },
    set groupEl(el) {
      groupEl = el;
    },
    get inputDisabled() {
      return inputDisabled;
    },
    set inputDisabled(next) {
      inputDisabled = next;
    },
    clearOnEscape(event) {
      if (event.key === "Escape" && !event.defaultPrevented && !controller.isOpen() && controller.clear({ event })) {
        event.preventDefault();
      }
    },
  });

  const toFilter = $derived(
    filter === null
      ? false
      : filter
        ? (item: ListItem<unknown>, query: string) => (filter as (item: unknown, query: string) => boolean)(item.value, query)
        : undefined
  );
</script>

<Combobox
  bind:value={value as never}
  bind:query={inputValue}
  bind:open
  defaultValue={defaultValue as never}
  defaultQuery={defaultInputValue}
  multiple={multiple as never}
  items={data}
  filter={toFilter}
  {autoHighlight}
  highlightSelected
  {controller}
  disabled={disabled || inputDisabled || !!field?.disabled}
  name={name ?? field?.name}
  {required}
  itemToLabel={label}
  itemToValue={itemToStringValue as ((value: unknown) => string) | undefined}
  isItemEqualToValue={isItemEqualToValue as ((item: unknown, value: unknown) => boolean) | undefined}
  onValueChange={(next: unknown, details: ComboboxChangeDetails) => onValueChange?.(next as never, details)}
  onQueryChange={(next: string, details: ComboboxChangeDetails) => onInputValueChange?.(next, details)}
  onOpenChange={(next: boolean, details: ComboboxChangeDetails) => onOpenChange?.(next, details)}
>
  {@render children?.()}
</Combobox>
