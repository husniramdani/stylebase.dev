<script setup lang="ts">
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "../../../registry/stylebase-vue/ui/field"
import { Input } from "../../../registry/stylebase-vue/ui/input"

// The page preview: a field with a hint, one with an error, and one checked on blur.
// The groups use the same markup as the docs' PreviewGroup.

const checkEmail = (value: unknown) =>
  String(value).includes("@") ? null : "Enter a full email address."
</script>

<template>
  <section class="flex flex-col items-center gap-2.5">
    <h4 class="text-main/[0.62] dark:text-main/[0.57]">
      Label and description
    </h4>
    <div class="flex flex-wrap items-center justify-center gap-2.5">
      <Field class="w-72">
        <FieldLabel>Name</FieldLabel>
        <Input placeholder="Ada Lovelace" />
        <FieldDescription>Shown on your profile.</FieldDescription>
      </Field>
    </div>
  </section>
  <section class="flex flex-col items-center gap-2.5">
    <h4 class="text-main/[0.62] dark:text-main/[0.57]">Error</h4>
    <div class="flex flex-wrap items-center justify-center gap-2.5">
      <Field invalid class="w-72">
        <FieldLabel>Email</FieldLabel>
        <Input default-value="ada@" />
        <FieldError match>This email is already in use.</FieldError>
      </Field>
    </div>
  </section>
  <section class="flex flex-col items-center gap-2.5">
    <h4 class="text-main/[0.62] dark:text-main/[0.57]">Checked on blur</h4>
    <div class="flex flex-wrap items-center justify-center gap-2.5">
      <Field validation-mode="onBlur" :validate="checkEmail" class="w-72">
        <FieldLabel>Work email</FieldLabel>
        <Input placeholder="ada@example.com" />
        <FieldError />
      </Field>
    </div>
  </section>
</template>
