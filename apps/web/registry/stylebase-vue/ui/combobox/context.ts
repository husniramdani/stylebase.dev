import type { ListData, ListItem } from "@ui-sdk/vue/combobox"
import type { InjectionKey, Ref } from "vue"

/** What the parts share besides UI SDK's own state */
export type ComboboxContext = {
  label: (item: unknown) => string
  /** ComboboxInput's displayValue, which sets the text items show */
  display: Ref<((item: unknown) => string) | undefined>
  /** The input's box, which the list lines up with */
  group: Ref<HTMLElement | null>
  /** The root's controller, for the inputs' Escape */
  controller: { isOpen: () => boolean; clear: (options?: { event?: Event }) => boolean }
}

/** Escape on a closed list clears the value and the text, as Base UI's did */
export function clearOnEscape(event: KeyboardEvent, controller: ComboboxContext["controller"]) {
  if (event.key === "Escape" && !event.defaultPrevented && !controller.isOpen() && controller.clear({ event })) {
    event.preventDefault()
  }
}

export const COMBOBOX: InjectionKey<ComboboxContext> = Symbol("stylebase.combobox")

/** The text an item shows in the input and chips: its label, or the item itself */
export function labelOf(item: unknown): string {
  if (item == null) return ""
  if (typeof item === "object" && "label" in item) return String((item as { label: unknown }).label)
  return String(item)
}

/** A stable key for an item: its value, or the item itself */
export function keyOf(item: unknown, index: number): PropertyKey {
  if (item == null) return index
  if (typeof item === "object") return "value" in item ? String((item as { value: unknown }).value) : index
  return String(item)
}

const isGroup = (item: unknown): item is { value?: unknown; label?: unknown; items: readonly unknown[] } =>
  !!item && typeof item === "object" && "items" in item && Array.isArray((item as { items: unknown }).items)

type DataGroup = { type: "group"; label?: string; items: ListItem<unknown>[]; source: object }

/** Each item becomes UI SDK data whose value is the item itself, so slots and v-model see what was passed in */
export function toData(items: readonly unknown[], label: (item: unknown) => string): ListData<unknown> {
  return items.map((item) =>
    isGroup(item)
      ? ({
          type: "group",
          label: item.label != null ? String(item.label) : item.value == null ? undefined : String(item.value),
          items: item.items.map((child) => ({ value: child, label: label(child) })),
          source: item,
        } satisfies DataGroup)
      : { value: item, label: label(item) }
  ) as ListData<unknown>
}

/** A data entry back to what was passed in: the item, or the group with only its matching items */
export function sourceOf(entry: unknown): unknown {
  if (entry && typeof entry === "object" && "type" in entry && (entry as DataGroup).type === "group") {
    const group = entry as DataGroup
    return { ...group.source, items: group.items.map((item) => item.value) }
  }
  return entry && typeof entry === "object" && "value" in entry ? (entry as { value: unknown }).value : entry
}

/** The part of a Stylebase Field the combobox reads: its control id, label, name and disabled state */
export const FIELD = Symbol.for("stylebase.field") as InjectionKey<{
  controlId: Ref<string>
  labelId: Ref<string | undefined>
  state: Ref<{ disabled: boolean }>
  control: { base: (own: object) => Record<string, unknown> }
}>
