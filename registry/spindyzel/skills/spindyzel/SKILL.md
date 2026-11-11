---
name: spindyzel
description: Build UI with the Spindyzel design system (shadcn/ui on Base UI). Use when adding or styling components, forms, colors, typography, radius or shadows in a project that installed the Spindyzel style.
---

# Spindyzel

Spindyzel is a shadcn/ui registry on Base UI. Docs: https://stylebase.dev

## Install components

The project registers the namespace in `components.json`:

```json
{ "registries": { "@spindyzel": "https://stylebase.dev/r/{name}.json" } }
```

Add items with `pnpm dlx shadcn@latest add @spindyzel/<name>` (or npx). Items:
button, field, input, textarea, select, combobox, checkbox, switch,
segmented-control, tag-input, otp-field, fonts.

Before writing a control by hand, check whether one of these items covers it.
Read the installed file in `components/ui/` before changing it.

## Rules

- Use semantic tokens as Tailwind classes, never raw colors:
  `bg-background`, `bg-card`, `bg-muted`, `bg-popover`, `text-foreground`,
  `text-muted-foreground`, `text-placeholder`, `bg-primary text-primary-foreground`.
- Status: text in `text-destructive`, `text-warning`, `text-success`, `text-info`,
  on the matching soft fill `bg-destructive-soft`, `bg-warning-soft`, `bg-success-soft`, `bg-info-soft`.
- Edges are shadows, not borders: `shadow-card` for cards and fields,
  `shadow-card-hover` on hover, `shadow-card-focus` on focus, `shadow-popover` for floating layers.
  Use `border` (hairline) only for dividers inside a surface.
- Radius: `rounded-lg` (7px) for controls, `rounded-xl` for cards and menus, `rounded-sm` for chips.
- Text: Inter via `font-sans`, 13px body (`text-[13px]`), `text-xs` for hints,
  `font-medium` for labels. Optional fonts from the fonts item: `font-jakarta`, `font-pixel`.
- To change the theme, override `--sui-*` tokens in CSS, never shadcn's variables
  directly. Each `--sui-X` drives the class `X`: `--sui-card` is `bg-card`,
  `--sui-primary` is `bg-primary`. Also `--sui-font` and `--sui-radius`.
- Dark mode is the `.dark` class on `<html>`. Tokens switch on their own; do not add `dark:` color overrides.
- Wrap form controls in `Field` with `FieldLabel`, and `FieldDescription` or `FieldError`, so
  labels and errors are linked to the control.
- Keep keyboard focus visible: do not remove `focus-visible` rings from components.
