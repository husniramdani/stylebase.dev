<script setup lang="ts">
import { ref } from "vue"

import { TextArea } from "../../../registry/stylebase-vue/ui/text-area"

// The preview: a company context with a count and More room, and a reviewer note that sends with ⌘ or Ctrl Enter.

const context = `We're Acme, a 40-person B2B company selling scheduling software to clinics in Germany and Austria.
Common terms: MRR, churn, onboarding call, practice (= customer).
Answer in English unless someone writes in German.`

// Apple keyboards say ⌘, others Ctrl
const sendHint = /Mac|iP(hone|ad|od)/.test(navigator.platform) ? "⌘ Enter to send" : "Ctrl Enter to send"

const note = ref("")
const sent = ref(false)

function onNote(value: string) {
  note.value = value
  sent.value = false
}
function send(value: string) {
  if (!value.trim()) return
  note.value = ""
  sent.value = true
}
</script>

<template>
  <div class="ta-demo">
    <form class="ta-democ" @submit.prevent>
      <TextArea
        label="Company context"
        hint="Added to every chat in this workspace."
        :default-value="context"
        :maxlength="2000"
        counter
        expandable
        :expanded-rows="12"
      />
      <TextArea
        label="Note for the reviewer"
        optional
        placeholder="What should they look at first?"
        :min-rows="2"
        :model-value="note"
        :hint="sent ? 'Sent – thanks!' : sendHint"
        @update:model-value="onNote"
        @submit-shortcut="send"
      />
    </form>
  </div>
</template>

<style>
.ta-demo { grid-template-columns: minmax(0px, 400px); place-content: center; width: 100%; display: grid; }
.ta-democ { box-sizing: border-box; background: rgb(255, 255, 255); border-radius: 10px; gap: 18px; min-width: 0px; margin: 0px; padding: 20px; display: grid; box-shadow: rgba(0, 0, 0, 0.06) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.1) 0px 1px 1px -1px, rgba(0, 0, 0, 0.05) 0px 1px 2px; }
:where(.dark, [data-theme="dark"]) .ta-democ { background: rgb(20, 20, 22); box-shadow: rgba(255, 255, 255, 0.1) 0px 0px 0px 0.5px, rgba(0, 0, 0, 0.4) 0px 1px 2px; }
.stage:has(.ta-demo) { height: 600px; padding: 40px 24px; }
@media (width <= 560px) {
  .stage:has(.ta-demo) { height: auto; min-height: 600px; padding: 120px 12px 24px; }
  .ta-democ { padding: 16px; }
}
.doc-card__preview .ta-demo { zoom: 0.5; grid-template-columns: 400px; }
</style>
