<script lang="ts">
import { cva, type VariantProps } from "class-variance-authority"

export const inputVariants = cva(
  "w-full min-w-0 rounded-lg bg-surface text-[13px] text-main shadow-card transition-[box-shadow,background-color] outline-none file:mr-2 file:border-0 file:bg-transparent file:text-[13px] file:font-medium file:text-main placeholder:text-placeholder read-only:bg-subtle read-only:shadow-[0_0_0_0.5px_var(--sui-border)] hover:shadow-card-hover focus:shadow-card-focus disabled:cursor-not-allowed disabled:bg-subtle disabled:opacity-55 disabled:shadow-[0_0_0_0.5px_var(--sui-border)] aria-invalid:shadow-[0_0_0_1px_color-mix(in_srgb,var(--sui-danger)_55%,transparent)] pointer-coarse:text-base",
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

/** What Input tells a surrounding Field – Field provides it under this key */
export const FIELD_KEY = Symbol.for("stylebase.field") as InjectionKey<{
  valueChanged: (value: string) => void
}>
</script>

<script setup lang="ts">
/*
 * Input – a text field on @ui-sdk/vue: card surface with a hairline edge that firms up on hover and focus. 28/32/36px.
 * Inside a Field it takes the field's id, name, label, description and validation.
 * Bind it with v-model, or leave it unbound and set defaultValue.
 */
import { Input as InputPrimitive } from "@ui-sdk/vue/input"
import { cn } from "cn"
import {
  computed,
  inject,
  ref,
  useAttrs,
  watch,
  type ComponentPublicInstance,
  type InjectionKey,
} from "vue"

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
  {
    size: "default",
    modelValue: undefined,
    defaultValue: undefined,
    id: undefined,
    name: undefined,
  }
)

const emit = defineEmits<{ "update:modelValue": [value: string] }>()

const attrs = useAttrs()
const field = inject(FIELD_KEY, null)
const el = ref<ComponentPublicInstance | null>(null)

// A bound value set from outside fires no input event: the field hears of it here
watch(
  () => props.modelValue,
  (value) => {
    if (value != null) field?.valueChanged(String(value))
  }
)

const inputAttrs = computed(() => {
  const { class: className, ...rest } = attrs
  return {
    "data-slot": "input",
    "data-size": props.size,
    // Left out when unset, so a surrounding Field's id and name apply
    ...(props.id !== undefined && { id: props.id }),
    ...(props.name !== undefined && { name: props.name }),
    ...rest,
    class: cn(inputVariants({ size: props.size }), className as string),
  }
})

defineExpose({
  focus: () => (el.value?.$el as HTMLInputElement | undefined)?.focus(),
})
</script>

<template>
  <InputPrimitive
    ref="el"
    v-bind="inputAttrs"
    :disabled="disabled || undefined"
    :model-value="modelValue == null ? undefined : String(modelValue)"
    :default-value="modelValue != null ? undefined : String(defaultValue ?? '')"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
