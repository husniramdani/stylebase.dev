<script setup lang="ts">
import { ref } from "vue"

import { TextField } from "../../../registry/stylebase-vue/ui/text-field"

// The preview: a workspace form – a name with a count and ×, a URL with a prefix and a live check,
// an optional billing email, a password with show/hide and a read-only API key to copy.

const slug = ref("maya-labs")
const email = ref("maya@acme")
</script>

<template>
  <div class="tf-demo">
    <form class="tf-democ" novalidate @submit.prevent>
      <TextField
        label="Workspace name"
        default-value="Maya Labs"
        :maxlength="32"
        counter
        clearable
      />
      <TextField
        v-model="slug"
        label="Workspace URL"
        prefix="acme.app/"
        spellcheck="false"
        autocapitalize="none"
        hint="Lowercase letters, numbers and dashes."
        :error="
          slug && !/^[a-z0-9-]+$/.test(slug)
            ? 'Only lowercase letters, numbers and dashes.'
            : undefined
        "
      />
      <TextField
        v-model="email"
        label="Billing email"
        type="email"
        optional
        hint="Invoices go here."
        :error="
          email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)
            ? 'Enter a full email, like maya@acme.com'
            : undefined
        "
      />
      <TextField
        label="Password"
        type="password"
        default-value="orbit-lantern-42"
        autocomplete="new-password"
      />
      <TextField
        label="API key"
        default-value="sb_demo_4f9a2c71e8b3"
        readonly
        copyable
        input-class="tf-democ__mono"
      />
    </form>
  </div>
</template>

<style>
.tf-demo { display: grid; grid-template-columns: minmax(0, 360px); place-content: center; width: 100%; }
.tf-demo .tf-democ__mono { letter-spacing: -0.01em; font-family: ui-monospace, "SF Mono", Menlo, monospace; font-size: 12.5px; }
.tf-democ {
  box-sizing: border-box; display: grid; gap: 16px; min-width: 0; margin: 0; padding: 20px; border-radius: 10px; background: rgb(255, 255, 255);
  box-shadow: rgba(0, 0, 0, 0.06) 0 0 0 0.5px, rgba(0, 0, 0, 0.1) 0 1px 1px -1px, rgba(0, 0, 0, 0.05) 0 1px 2px;
}
:where(.dark, [data-theme="dark"]) .tf-democ {
  background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0 0 0 0.5px, rgba(0, 0, 0, 0.4) 0 1px 2px;
}
.stage:has(.tf-demo) { height: 560px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.tf-demo) { height: auto; min-height: 560px; padding: 120px 12px 24px; }
  .tf-democ { padding: 16px; }
}
.doc-card__preview .tf-demo { zoom: 0.5; grid-template-columns: 360px; }
</style>
