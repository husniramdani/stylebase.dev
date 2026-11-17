<script setup lang="ts">
import { ref } from "vue"

import {
  NotificationStack,
  type Notice,
} from "../../../registry/stylebase-vue/ui/notification-stack"

// The preview: three stacked notices. Dismissing the last one brings the
// stack back after a moment.

const notices: Notice[] = [
  {
    id: "dark-mode",
    badge: "New",
    title: "Dark mode is here",
    text: "Every screen now follows your system theme – or pick one yourself in settings.",
    action: { label: "Try it" },
    pattern: "orbit",
  },
  {
    id: "maintenance",
    badge: "Notice",
    title: "Scheduled maintenance",
    text: "We'll be offline on Sunday from 02:00 to 03:00 UTC. Your data stays safe.",
    action: { label: "View status", href: "#", external: true },
    pattern: "grid",
  },
  {
    id: "invite",
    badge: "Invite",
    title: "Mara invited you to Design Ops",
    text: "Join the workspace to see shared projects, files and comments.",
    action: { label: "Accept invite" },
    pattern: "rays",
  },
]

const key = ref(0)
const remaining = ref(notices.length)

function onDismiss() {
  if (remaining.value > 1) {
    remaining.value--
    return
  }
  window.setTimeout(() => {
    remaining.value = notices.length
    key.value++
  }, 1200)
}
</script>

<template>
  <div class="notice-demo">
    <NotificationStack :key="key" :notices="notices" @dismiss="onDismiss" />
  </div>
</template>

<style>
.notice-demo { grid-template-columns: minmax(0px, 380px); place-content: center; width: 100%; display: grid; }
.doc-card__preview .notice-demo { grid-template-columns: auto; position: absolute; inset: 0px; }
.doc-card__preview .notice-demo .ui-ns, .doc-card__preview .notice-demo .ui-nsc { zoom: 0.62; width: 380px; max-width: none; }
</style>
