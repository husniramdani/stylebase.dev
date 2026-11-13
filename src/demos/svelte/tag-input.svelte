<!--
  The preview: an invite form with an email field (avatars, split on spaces, at most 10, checked as emails)
  and an optional labels field.
  Mirrors src/demos/tag-input.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { TagInput } from "../../../registry/stylebase-svelte/ui/tag-input/index.js";

  const email = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
</script>

<div class="tag-demo">
  <form class="tag-democ" onsubmit={(event) => event.preventDefault()}>
    <TagInput
      label="Invite people"
      hint="Paste a whole list – commas, spaces or new lines."
      defaultValue={["maya@acme.com", "jonas@acme.com"]}
      placeholder="name@company.com"
      avatar
      splitOnSpace
      max={10}
      normalize={(value) => value.trim().toLowerCase()}
      validate={(value) => (email.test(value) ? true : `“${value}” doesn't look like an email address.`)}
    />
    <TagInput
      label="Labels"
      optional
      hint="Press Enter or a comma after each one."
      placeholder="Add a label"
      defaultValue={["Onboarding", "Q4 launch"]}
    />
  </form>
</div>

<style>:global {
.tag-demo { grid-template-columns: minmax(0px, 400px); place-content: center; width: 100%; display: grid; }
.tag-democ { box-sizing: border-box; background: rgb(255, 255, 255); border-radius: 10px; gap: 18px; min-width: 0px; margin: 0px; padding: 20px; display: grid; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .tag-democ { background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
.stage:has(.tag-demo) { height: 520px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.tag-demo) { height: auto; min-height: 520px; padding: 120px 12px 24px; }
  .tag-democ { padding: 16px; }
}
.doc-card__preview .tag-demo { zoom: 0.55; grid-template-columns: 400px; }
}</style>
