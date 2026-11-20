// Classes shared by several combobox parts

export const iconButton =
  "grid size-6 shrink-0 place-items-center rounded-[calc(var(--radius)-2px)] text-muted transition-colors outline-none hover:bg-subtle hover:text-main focus-visible:outline-2 focus-visible:outline-focus disabled:pointer-events-none data-disabled:pointer-events-none [&_svg]:size-4"

export const item =
  "relative flex min-h-8 w-full cursor-default items-center gap-2 rounded-md py-1.5 pr-8 pl-2 text-[13px] outline-hidden select-none data-highlighted:bg-[color-mix(in_srgb,var(--sui-main)_5%,transparent)] pointer-coarse:min-h-12 pointer-coarse:text-[15px] data-[selected]:font-medium data-disabled:pointer-events-none data-disabled:text-placeholder [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 [&_svg:not([class*='text-'])]:text-muted"

export const content =
  "group/combobox-content relative max-h-(--available-height) w-(--anchor-width) max-w-(--available-width) min-w-36 origin-(--transform-origin) overflow-hidden rounded-xl bg-overlay text-main shadow-popover duration-150 [--list-height:var(--available-height)] data-[side=bottom]:slide-in-from-top-1 data-[side=top]:slide-in-from-bottom-1 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95"

export const chips =
  "flex min-h-8 w-full flex-wrap items-center gap-1 rounded-lg bg-surface px-1 py-[3px] text-[13px] shadow-card transition-shadow focus-within:shadow-card-focus hover:shadow-card-hover pointer-coarse:gap-x-2 pointer-coarse:gap-y-4 has-aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)]"

export const chip =
  "flex h-6 max-w-full items-center gap-1 rounded-sm pointer-coarse:h-8 bg-[color-mix(in_srgb,var(--sui-main)_4.5%,transparent)] pl-2 text-[12.5px] whitespace-nowrap text-main shadow-[inset_0_0_0_0.5px_var(--sui-border)] outline-none not-has-data-[slot=combobox-chip-remove]:pr-2 has-disabled:pointer-events-none has-disabled:opacity-50 focus-visible:bg-[color-mix(in_srgb,var(--sui-main)_10%,transparent)] data-highlighted:bg-[color-mix(in_srgb,var(--sui-main)_10%,transparent)]"
