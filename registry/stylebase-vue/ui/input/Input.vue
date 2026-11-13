<script lang="ts">
import { cva, type VariantProps } from "class-variance-authority"

export const inputVariants = cva(
  "w-full min-w-0 rounded-lg bg-surface text-[13px] text-ink shadow-card transition-[box-shadow,background-color] outline-none file:mr-2 file:border-0 file:bg-transparent file:text-[13px] file:font-medium file:text-ink placeholder:text-placeholder read-only:bg-subtle read-only:shadow-[0_0_0_0.5px_var(--sui-border)] hover:shadow-card-hover focus:shadow-card-focus disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-55 disabled:shadow-[0_0_0_0.5px_var(--sui-border)] aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)] pointer-coarse:text-base",
  {
    variants: {
      size: {
        sm: "h-7 rounded-[calc(var(--radius)-1px)] px-2",
        default: "h-8 px-2.5",
        lg: "h-9 rounded-[calc(var(--radius)+1px)] px-3 text-sm",
      },
    },
    defaultVariants: {
      size: "default",
    },
  }
)

export type InputSize = NonNullable<VariantProps<typeof inputVariants>["size"]>

/** The part of a surrounding Field that Input uses – Field provides it under this key */
type FieldControl = {
  base: (own: { id?: string; name?: string; disabled?: boolean }) => Record<string, unknown>
  validation: (describedBy: unknown, disabled?: boolean) => Record<string, unknown>
  data: (disabled?: boolean) => Record<string, string | undefined>
  register: (el: HTMLInputElement | null, id?: string, value?: string) => void
  input: (value: string) => void
  valueChanged: (value: string) => void
  focus: () => void
  blur: (value: string) => void
  enter: (value: string) => void
}
export const FIELD_KEY = Symbol.for("stylebase.field") as InjectionKey<{ control: FieldControl }>
</script>

<script setup lang="ts">
/*
 * Input – a text field: card surface with a hairline edge that firms up on hover and focus. 28/32/36px.
 * Inside a Field it takes the field's id, name, label, description and validation.
 * Bind it with v-model, or leave it unbound and set defaultValue.
 */
import { cn } from "cn"
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, useAttrs, useId, watch, type InjectionKey } from "vue"

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    /** sm 28 · default 32 · lg 36 high */
    size?: InputSize
    /** The text – bind it with v-model */
    modelValue?: string | number | null
    /** Starting text when unbound */
    defaultValue?: string | number
    id?: string
    name?: string
    disabled?: boolean
  }>(),
  { size: "default", modelValue: undefined, defaultValue: undefined, id: undefined, name: undefined }
)

const emit = defineEmits<{ "update:modelValue": [value: string] }>()

const attrs = useAttrs()
const field = inject(FIELD_KEY, null)?.control ?? null
const autoId = useId()
const el = ref<HTMLInputElement | null>(null)
const bound = () => props.modelValue != null

const inputAttrs = computed(() => {
  const { class: className, ...rest } = attrs
  const own = { id: props.id, name: props.name, disabled: props.disabled }
  return {
    "data-slot": "input",
    "data-size": props.size,
    ...(field ? field.base(own) : { ...own, id: props.id ?? autoId }),
    // Only a bound input sets value: Vue writes it to the value attribute too, which form.reset() goes back to
    ...(bound() ? { value: String(props.modelValue) } : { defaultValue: props.defaultValue }),
    ...rest,
    ...(field ? field.validation(rest["aria-describedby"], props.disabled) : {}),
    ...(field ? field.data(props.disabled) : { "data-disabled": props.disabled ? "" : undefined }),
    class: cn(inputVariants({ size: props.size }), className as string),
  }
})

onMounted(() => field?.register(el.value, props.id, bound() ? String(props.modelValue) : undefined))
onBeforeUnmount(() => field?.register(null))

// A bound value that changes – typed or set from outside – goes to the field's checks
watch(
  () => props.modelValue,
  (value) => {
    if (value != null) field?.valueChanged(String(value))
  }
)

function onInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  emit("update:modelValue", value)
  if (bound()) {
    // The input shows the bound value: when v-model didn't take the change, put it back
    nextTick(() => {
      if (el.value && bound() && el.value.value !== String(props.modelValue)) el.value.value = String(props.modelValue)
    })
    return
  }
  if (!event.defaultPrevented) field?.input(value)
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === "Enter") field?.enter((event.currentTarget as HTMLInputElement).value)
}

defineExpose({ focus: () => el.value?.focus() })
</script>

<template>
  <input
    ref="el"
    v-bind="inputAttrs"
    @input="onInput"
    @focus="field?.focus()"
    @blur="field?.blur(($event.currentTarget as HTMLInputElement).value)"
    @keydown="onKeydown"
  />
</template>
