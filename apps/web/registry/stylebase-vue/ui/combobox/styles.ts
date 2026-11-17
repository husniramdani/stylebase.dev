// Classes shared by several combobox parts

export const iconButton =
  "grid size-6 shrink-0 place-items-center rounded-[calc(var(--radius)-2px)] text-muted transition-colors outline-none hover:bg-subtle hover:text-ink focus-visible:outline-2 focus-visible:outline-focus disabled:pointer-events-none [&_svg]:size-4"

export const item =
  "relative flex min-h-8 w-full cursor-default items-center gap-2 rounded-md py-1.5 pr-8 pl-2 text-[13px] outline-hidden select-none data-highlighted:bg-[color-mix(in_srgb,var(--sui-ink)_5%,transparent)] pointer-coarse:min-h-10 pointer-coarse:text-[15px] data-[state=checked]:font-medium data-disabled:pointer-events-none data-disabled:text-placeholder [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted"

export const content =
  "group/combobox-content relative isolate z-50 max-h-(--reka-combobox-content-available-height) w-(--reka-combobox-trigger-width) max-w-(--reka-combobox-content-available-width) min-w-36 origin-(--reka-combobox-content-transform-origin) overflow-hidden rounded-xl bg-overlay text-ink shadow-popover duration-150 data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1 data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"

export const chips =
  "flex min-h-8 w-full flex-wrap items-center gap-1 rounded-lg bg-surface px-1 py-[3px] text-[13px] shadow-card transition-shadow focus-within:shadow-card-focus hover:shadow-card-hover has-aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)]"

export const chip =
  "flex h-6 max-w-full items-center gap-1 rounded-sm bg-[color-mix(in_srgb,var(--sui-ink)_4.5%,transparent)] pl-2 text-[12.5px] whitespace-nowrap text-ink shadow-[inset_0_0_0_0.5px_var(--sui-border)] outline-none not-has-data-[slot=combobox-chip-remove]:pr-2 has-disabled:pointer-events-none has-disabled:opacity-50 data-highlighted:bg-[color-mix(in_srgb,var(--sui-ink)_10%,transparent)]"
