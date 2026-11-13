import type { InjectionKey, Ref } from "vue"

/** Marks the next highlight as the user's (arrow keys, hover) – other highlights are reka-ui's own and get cleared */
export const NAVIGATION: InjectionKey<{ mark: () => void; take: () => boolean; auto: () => boolean }> = Symbol("stylebase.combobox.navigation")

/** Esc on a closed list clears the value, as in Base UI. Returns whether it did. */
export function clearOnEscape(
  event: KeyboardEvent,
  root: { open: Ref<boolean>; multiple: Ref<boolean>; modelValue: Ref<unknown> }
) {
  const value = root.modelValue.value
  const empty = Array.isArray(value) ? value.length === 0 : value == null
  if (event.key !== "Escape" || root.open.value || empty) return false
  event.preventDefault()
  root.modelValue.value = root.multiple.value ? [] : null
  return true
}

/** The items given to Combobox, for ComboboxList to render */
export const ITEMS: InjectionKey<Ref<readonly unknown[] | undefined>> = Symbol("stylebase.combobox.items")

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
