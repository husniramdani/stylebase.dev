<!--
  The preview: a workspace settings form – a name with a count and a ×, a URL with a prefix, an email, a password
  with show/hide and a read-only API key with copy. The URL and the email check themselves as you type.
  Mirrors src/demos/text-field.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { TextField } from "../../../registry/stylebase-svelte/ui/text-field/index.js";

  let slug = $state("maya-labs");
  let email = $state("maya@acme");
</script>

<div class="tf-demo">
  <form class="tf-democ" novalidate onsubmit={(event) => event.preventDefault()}>
    <TextField label="Workspace name" defaultValue="Maya Labs" maxlength={32} counter clearable />
    <TextField
      label="Workspace URL"
      prefix="acme.app/"
      bind:value={slug}
      spellcheck={false}
      autocapitalize="none"
      hint="Lowercase letters, numbers and dashes."
      error={slug && !/^[a-z0-9-]+$/.test(slug) ? "Only lowercase letters, numbers and dashes." : undefined}
    />
    <TextField
      label="Billing email"
      type="email"
      optional
      bind:value={email}
      hint="Invoices go here."
      error={email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) ? "Enter a full email, like maya@acme.com" : undefined}
    />
    <TextField label="Password" type="password" defaultValue="orbit-lantern-42" autocomplete="new-password" />
    <TextField label="API key" defaultValue="sb_demo_4f9a2c71e8b3" readonly copyable inputClass="tf-democ__mono" />
  </form>
</div>

<style>:global {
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
}</style>
