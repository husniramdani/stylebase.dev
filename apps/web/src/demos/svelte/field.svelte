<!--
  The page preview: a field with a hint, one with an error, and one checked on blur.
  Mirrors the PreviewGroups in src/pages/field.tsx prop for prop, in the same markup as PreviewGroup.
-->
<script lang="ts">
  import {
    Field,
    FieldDescription,
    FieldError,
    FieldLabel,
  } from "../../../registry/stylebase-svelte/ui/field/index.js";
  import { Input } from "../../../registry/stylebase-svelte/ui/input/index.js";

  function checkEmail(value: unknown) {
    return String(value).includes("@") ? null : "Enter a full email address.";
  }
</script>

<section class="flex flex-col items-center gap-2.5">
  <h4 class="text-main/[0.62] dark:text-main/[0.57]">Label and description</h4>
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
      <Input defaultValue="ada@" />
      <FieldError match>This email is already in use.</FieldError>
    </Field>
  </div>
</section>
<section class="flex flex-col items-center gap-2.5">
  <h4 class="text-main/[0.62] dark:text-main/[0.57]">Checked on blur</h4>
  <div class="flex flex-wrap items-center justify-center gap-2.5">
    <Field validationMode="onBlur" validate={checkEmail} class="w-72">
      <FieldLabel>Work email</FieldLabel>
      <Input placeholder="ada@example.com" />
      <FieldError />
    </Field>
  </div>
</section>
