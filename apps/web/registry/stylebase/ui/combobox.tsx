"use client"

import * as React from "react"
import {
  ComboboxChip as ComboboxChipPrimitive,
  ComboboxChipRemove,
  ComboboxChips as ComboboxChipsPrimitive,
  ComboboxClear,
  ComboboxContent as ComboboxContentPrimitive,
  ComboboxEmpty as ComboboxEmptyPrimitive,
  ComboboxGroup as ComboboxGroupPrimitive,
  ComboboxGroupLabel,
  ComboboxInput as ComboboxInputPrimitive,
  ComboboxItem as ComboboxItemPrimitive,
  ComboboxItemIndicator,
  ComboboxList as ComboboxListPrimitive,
  Combobox as ComboboxPrimitive,
  ComboboxSeparator as ComboboxSeparatorPrimitive,
  ComboboxTrigger,
  ComboboxValue as ComboboxValuePrimitive,
  createComboboxController,
  type ComboboxContentState,
  type ListData,
  type ListItem,
} from "@ui-sdk/react/combobox"
import { cn } from "cn"
import { CheckIcon, ChevronDownIcon, XIcon } from "lucide-react"

// UI SDK owns the behaviour: filtering, highlight, keyboard, the popup, ARIA
// and the form value. These parts keep Stylebase's names and props and add
// its styles, and add two behaviours of their own: opening highlights the
// chosen item, and Escape on a closed list clears the value.

type ChangeDetails = { reason: string; event?: Event; cancel?: () => void }

/** A group of items, for grouped lists: { value: "Fruits", items: [...] } */
type ComboboxGroupItems<Item = unknown> = {
  value?: unknown
  items: readonly Item[]
}

type ComboboxProps = {
  /** The full list. The combobox filters it as the user types and passes the matches to ComboboxList. */
  items?: readonly unknown[]
  /** The chosen value; an array with multiple. */
  value?: unknown
  /** The value at first render, when you don't control value. */
  defaultValue?: unknown
  /** Runs when the user picks, removes or clears a value */
  onValueChange?: (value: never, details: ChangeDetails) => void
  /** Lets the user pick more than one item */
  multiple?: boolean
  /** The typed text */
  inputValue?: string
  /** The typed text at first render */
  defaultInputValue?: string
  /** Runs when the typed text changes */
  onInputValueChange?: (value: string, details: ChangeDetails) => void
  /** Whether the list is open */
  open?: boolean
  /** Whether the list is open at first render */
  defaultOpen?: boolean
  /** Runs when the list opens or closes */
  onOpenChange?: (open: boolean, details: ChangeDetails) => void
  /** Your own match rule. Pass null to turn filtering off, for example when the server filters. */
  filter?: ((item: never, query: string) => boolean) | null
  /** Highlights the first match while the user types, so Enter picks it */
  autoHighlight?: boolean
  /** Blocks all interaction */
  disabled?: boolean
  /** Shows the value without letting it change */
  readOnly?: boolean
  /** The field name used when the form is sent */
  name?: string
  /** The form must have a value */
  required?: boolean
  /** The text an item shows and filters on; by default its label, value, or the item itself */
  itemToStringLabel?: (item: never) => string
  /** The string an item sends with a form; by default its value or the item itself */
  itemToStringValue?: (item: never) => string
  /** When an item counts as chosen; by default the items' form strings match */
  isItemEqualToValue?: (item: never, value: never) => boolean
  children?: React.ReactNode
}

type Controller = ReturnType<typeof createComboboxController>

type ComboboxContextValue = {
  label: (item: unknown) => string
  controller: Controller
  /** The input's box, which the list lines up with */
  group: HTMLElement | null
  setGroup: (el: HTMLElement | null) => void
}

const ComboboxContext = React.createContext<ComboboxContextValue | null>(null)
const GroupContext = React.createContext<readonly unknown[] | undefined>(
  undefined
)

function useStylebaseCombobox() {
  const context = React.useContext(ComboboxContext)
  if (!context) {
    throw new Error("Combobox parts must be placed inside <Combobox>")
  }
  return context
}

// The text shown for an item, as every Stylebase framework derives it
function labelOf(item: unknown, toLabel?: (item: unknown) => string) {
  if (toLabel && item != null) return toLabel(item) ?? ""
  if (item && typeof item === "object") {
    if ("label" in item && item.label != null) return String(item.label)
    if ("value" in item) return String(item.value)
  }
  if (item == null) return ""
  if (typeof item === "string") return item
  try {
    return JSON.stringify(item)
  } catch {
    return String(item)
  }
}

const isGroup = (item: unknown): item is ComboboxGroupItems =>
  !!item &&
  typeof item === "object" &&
  "items" in item &&
  Array.isArray(item.items)

type DataGroup = {
  type: "group"
  label?: string
  items: ListItem<unknown>[]
  source: ComboboxGroupItems
}

// Each item becomes UI SDK data whose value is the item itself, so the parts
// and callbacks see what was passed in
function toData(
  items: readonly unknown[],
  label: (item: unknown) => string
): ListData<unknown> {
  return items.map((item) =>
    isGroup(item)
      ? ({
          type: "group",
          label: item.value == null ? undefined : String(item.value),
          items: item.items.map((child) => ({
            value: child,
            label: label(child),
          })),
          source: item,
        } satisfies DataGroup)
      : { value: item, label: label(item) }
  ) as ListData<unknown>
}

// A data entry back to what was passed in: the item, or the group with only its matching items
const sourceOf = (entry: NonNullable<ComboboxContentState["items"]>[number]) =>
  typeof entry === "object" && "type" in entry && entry.type === "group"
    ? {
        ...(entry as unknown as DataGroup).source,
        items: (entry as unknown as DataGroup).items.map((item) => item.value),
      }
    : typeof entry === "object" && entry && "value" in entry
      ? entry.value
      : entry

function Combobox({
  items,
  inputValue,
  defaultInputValue,
  onInputValueChange,
  filter,
  itemToStringLabel,
  itemToStringValue,
  children,
  ...props
}: ComboboxProps) {
  const label = React.useCallback(
    (item: unknown) =>
      labelOf(
        item,
        itemToStringLabel as ((item: unknown) => string) | undefined
      ),
    [itemToStringLabel]
  )
  const data = React.useMemo(
    () => items && toData(items, label),
    [items, label]
  )
  const [group, setGroup] = React.useState<HTMLElement | null>(null)
  const [controller] = React.useState(createComboboxController)
  const context = React.useMemo(
    () => ({ label, controller, group, setGroup }),
    [label, controller, group]
  )
  const toFilter =
    filter === null
      ? false
      : filter
        ? (item: ListItem<unknown>, query: string) =>
            filter(item.value as never, query)
        : undefined
  return (
    <ComboboxContext.Provider value={context}>
      <ComboboxPrimitive
        {...(props as object)}
        items={data}
        query={inputValue}
        defaultQuery={defaultInputValue}
        onQueryChange={onInputValueChange}
        filter={toFilter}
        itemToLabel={label}
        itemToValue={
          itemToStringValue as ((value: unknown) => string) | undefined
        }
        controller={controller as never}
        highlightSelected
      >
        {children}
      </ComboboxPrimitive>
    </ComboboxContext.Provider>
  )
}

// Escape on a closed list clears the value and the text
function clearOnEscape(
  controller: Controller,
  onKeyDown?: React.KeyboardEventHandler<HTMLInputElement>
): React.KeyboardEventHandler<HTMLInputElement> {
  return (event) => {
    onKeyDown?.(event)
    if (
      event.key === "Escape" &&
      !event.defaultPrevented &&
      !controller.isOpen() &&
      controller.clear({ event: event.nativeEvent })
    ) {
      event.preventDefault()
    }
  }
}

const iconButton =
  "grid size-6 shrink-0 place-items-center rounded-[calc(var(--radius)-2px)] text-muted transition-colors outline-none hover:bg-subtle hover:text-main focus-visible:outline-2 focus-visible:outline-focus disabled:pointer-events-none data-disabled:pointer-events-none [&_svg]:size-4"

function ComboboxValue({
  children,
  placeholder,
}: {
  /** Renders the value: (value) => …; with multiple, map the array to chips */
  children?: React.ReactNode | ((value: never) => React.ReactNode)
  /** Shown while nothing is chosen */
  placeholder?: React.ReactNode
}) {
  return (
    <ComboboxValuePrimitive>
      {(state) =>
        typeof children === "function"
          ? children(state.value as never)
          : (children ??
            (!state.label && placeholder != null ? placeholder : state.label))
      }
    </ComboboxValuePrimitive>
  )
}

function ComboboxInput({
  className,
  showTrigger = true,
  showClear = false,
  onKeyDown,
  ...props
}: Omit<React.ComponentProps<typeof ComboboxInputPrimitive>, "className"> & {
  className?: string
  /** Shows the chevron button that opens the list */
  showTrigger?: boolean
  /** Shows an × button, labeled "Clear", that clears the value */
  showClear?: boolean
}) {
  const { setGroup, controller } = useStylebaseCombobox()
  return (
    <div
      ref={setGroup}
      role="group"
      data-slot="combobox-input-group"
      className={cn(
        "flex h-8 w-full min-w-0 items-center gap-0.5 rounded-lg bg-surface pr-1 shadow-card pointer-coarse:h-9.5 transition-[box-shadow,background-color] hover:shadow-card-hover has-focus-visible:shadow-card-focus has-disabled:cursor-not-allowed has-disabled:bg-subtle has-disabled:not-group-data-disabled/field:opacity-55 has-aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)]",
        className
      )}
    >
      <ComboboxInputPrimitive
        className="h-full min-w-0 flex-1 bg-transparent pl-2.5 text-[13px] text-main outline-none placeholder:text-placeholder disabled:cursor-not-allowed pointer-coarse:text-base"
        onKeyDown={clearOnEscape(controller, onKeyDown)}
        {...props}
      />
      {showClear && (
        <ComboboxClear aria-label="Clear" className={iconButton}>
          <XIcon />
        </ComboboxClear>
      )}
      {showTrigger && (
        <ComboboxTrigger
          className={cn(
            iconButton,
            "[&_svg]:transition-transform data-open:[&_svg]:rotate-180"
          )}
        >
          <ChevronDownIcon />
        </ComboboxTrigger>
      )}
    </div>
  )
}

function ComboboxContent({
  className,
  side = "bottom",
  sideOffset = 6,
  align = "start",
  alignOffset = 0,
  anchor,
  ...props
}: Omit<
  React.ComponentProps<typeof ComboboxContentPrimitive>,
  "anchor" | "side" | "className"
> & {
  className?: string
  /** Which side the list opens on. It flips when there is no room. */
  side?: "top" | "bottom" | "left" | "right" | "inline-start" | "inline-end"
  /** What the list lines up with: the ref from useComboboxAnchor, or an element */
  anchor?: React.RefObject<HTMLElement | null> | HTMLElement | null
}) {
  const { group } = useStylebaseCombobox()
  // Chips anchor the list themselves; a single input lines up with its whole box, chevron included
  const element =
    (anchor && "current" in anchor ? anchor.current : anchor) ?? group
  return (
    <ComboboxContentPrimitive
      side={
        side === "inline-start" ? "start" : side === "inline-end" ? "end" : side
      }
      sideOffset={sideOffset}
      align={align}
      alignOffset={alignOffset}
      anchor={element ?? undefined}
      className={cn(
        "group/combobox-content relative max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) min-w-36 origin-(--transform-origin) overflow-hidden rounded-xl bg-overlay text-main shadow-popover duration-150 [--list-height:var(--available-height)] data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95",
        className
      )}
      {...props}
    />
  )
}

function ComboboxList({
  className,
  children,
  ...props
}: Omit<
  React.ComponentProps<typeof ComboboxListPrimitive>,
  "children" | "className"
> & {
  className?: string
  /** One ComboboxItem per matching item: (item, index) => …; without items, the items as written */
  children?: React.ReactNode | ((item: never, index: number) => React.ReactNode)
}) {
  return (
    <ComboboxListPrimitive
      className={cn(
        "max-h-[min(18rem,var(--list-height))] scroll-py-1 overflow-y-auto overscroll-contain p-1 empty:p-0",
        className
      )}
      {...props}
    >
      {(state: ComboboxContentState) =>
        typeof children === "function"
          ? state.items?.map((entry, index) =>
              children(sourceOf(entry) as never, index)
            )
          : children
      }
    </ComboboxListPrimitive>
  )
}

function ComboboxItem({
  className,
  children,
  value = null,
  ...props
}: Omit<
  React.ComponentProps<typeof ComboboxItemPrimitive>,
  "value" | "label" | "className" | "children"
> & {
  className?: string
  children?: React.ReactNode
  /** The value this item stands for. Pass the item itself. */
  value?: unknown
}) {
  const { label } = useStylebaseCombobox()
  return (
    <ComboboxItemPrimitive
      value={value}
      label={label(value)}
      className={cn(
        "relative flex min-h-8 w-full cursor-default items-center gap-2 rounded-md py-1.5 pr-8 pl-2 text-[13px] outline-hidden select-none data-highlighted:bg-[color-mix(in_srgb,var(--sui-main)_5%,transparent)] pointer-coarse:min-h-12 pointer-coarse:text-[15px] data-[selected]:font-medium data-disabled:pointer-events-none data-disabled:text-placeholder [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted",
        className
      )}
      {...props}
    >
      {children}
      <ComboboxItemIndicator className="pointer-events-none absolute right-2 flex size-4 items-center justify-center">
        <CheckIcon className="pointer-events-none text-main" />
      </ComboboxItemIndicator>
    </ComboboxItemPrimitive>
  )
}

function ComboboxGroup({
  items,
  ...props
}: React.ComponentProps<typeof ComboboxGroupPrimitive> & {
  /** This group's items, for ComboboxCollection inside it */
  items?: readonly unknown[]
}) {
  return (
    <GroupContext.Provider value={items}>
      <ComboboxGroupPrimitive {...props} />
    </GroupContext.Provider>
  )
}

function ComboboxLabel({
  className,
  ...props
}: Omit<React.ComponentProps<typeof ComboboxGroupLabel>, "className"> & {
  className?: string
}) {
  return (
    <ComboboxGroupLabel
      data-slot="combobox-label"
      className={cn("px-2 pt-1.5 pb-1 text-xs text-muted", className)}
      {...props}
    />
  )
}

/** Inside a ComboboxGroup, renders each of the group's matching items */
function ComboboxCollection({
  children,
}: {
  children: (item: never, index: number) => React.ReactNode
}) {
  const items = React.useContext(GroupContext) ?? []
  return <>{items.map((item, index) => children(item as never, index))}</>
}

function ComboboxEmpty({
  className,
  ...props
}: Omit<React.ComponentProps<typeof ComboboxEmptyPrimitive>, "className"> & {
  className?: string
}) {
  return (
    <ComboboxEmptyPrimitive
      className={cn(
        "hidden w-full justify-center py-2.5 text-center text-[13px] text-muted data-empty:flex",
        className
      )}
      {...props}
    />
  )
}

function ComboboxSeparator({
  className,
  ...props
}: Omit<
  React.ComponentProps<typeof ComboboxSeparatorPrimitive>,
  "className"
> & {
  className?: string
}) {
  return (
    <ComboboxSeparatorPrimitive
      className={cn("-mx-1 my-1 h-px bg-border", className)}
      {...props}
    />
  )
}

function ComboboxChips({
  className,
  ...props
}: Omit<React.ComponentProps<typeof ComboboxChipsPrimitive>, "className"> & {
  className?: string
}) {
  return (
    <ComboboxChipsPrimitive
      className={cn(
        "flex min-h-8 w-full flex-wrap items-center gap-1 rounded-lg bg-surface px-1 py-[3px] text-[13px] shadow-card transition-shadow focus-within:shadow-card-focus hover:shadow-card-hover pointer-coarse:gap-x-2 pointer-coarse:gap-y-4 has-aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)]",
        className
      )}
      {...props}
    />
  )
}

function ComboboxChip({
  className,
  children,
  value,
  showRemove = true,
  ...props
}: Omit<
  React.ComponentProps<typeof ComboboxChipPrimitive>,
  "children" | "value" | "className"
> & {
  className?: string
  children?: React.ReactNode
  /** The value this chip stands for */
  value: unknown
  /** Shows the × button that removes the chip */
  showRemove?: boolean
}) {
  return (
    <ComboboxChipPrimitive
      value={value as never}
      className={cn(
        "flex h-6 max-w-full items-center gap-1 rounded-sm pointer-coarse:h-8 bg-[color-mix(in_srgb,var(--sui-main)_4.5%,transparent)] pl-2 text-[12.5px] whitespace-nowrap text-main shadow-[inset_0_0_0_0.5px_var(--sui-border)] outline-none not-has-data-[slot=combobox-chip-remove]:pr-2 focus-visible:bg-[color-mix(in_srgb,var(--sui-main)_10%,transparent)] has-disabled:pointer-events-none has-disabled:opacity-50 data-highlighted:bg-[color-mix(in_srgb,var(--sui-main)_10%,transparent)]",
        className
      )}
      {...props}
    >
      {(state) => (
        <>
          {children ?? state.label}
          {showRemove && (
            <ComboboxChipRemove
              aria-label={`Remove ${state.label}`}
              className="mr-0.5 grid size-[18px] place-items-center rounded-[4px] text-muted transition-colors hover:bg-[color-mix(in_srgb,var(--sui-main)_10%,transparent)] hover:text-main pointer-coarse:mr-[3px] pointer-coarse:size-[26px] [&_svg]:size-3"
            >
              <XIcon />
            </ComboboxChipRemove>
          )}
        </>
      )}
    </ComboboxChipPrimitive>
  )
}

function ComboboxChipsInput({
  className,
  onKeyDown,
  ...props
}: Omit<React.ComponentProps<typeof ComboboxInputPrimitive>, "className"> & {
  className?: string
}) {
  const { controller } = useStylebaseCombobox()
  return (
    <ComboboxInputPrimitive
      data-slot="combobox-chip-input"
      className={cn(
        "h-6 min-w-16 flex-1 bg-transparent px-1.5 text-[13px] outline-none placeholder:text-placeholder pointer-coarse:h-8 pointer-coarse:text-base",
        className
      )}
      onKeyDown={clearOnEscape(controller, onKeyDown)}
      {...props}
    />
  )
}

function useComboboxAnchor() {
  return React.useRef<HTMLDivElement | null>(null)
}

export {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxCollection,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxInput,
  ComboboxItem,
  ComboboxLabel,
  ComboboxList,
  ComboboxSeparator,
  ComboboxValue,
  useComboboxAnchor,
}
