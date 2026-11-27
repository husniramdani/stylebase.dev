<script setup lang="ts">
import { ref } from "vue"

import {
  MatrixOrb,
  type MatrixOrbState,
} from "../../../registry/stylebase-vue/ui/matrix-orb"
import { SegmentedControl } from "../../../registry/stylebase-vue/ui/segmented-control"

// The preview: the orb listening, with a switch under it for its three states.
// The components overview card shows the orb alone.

const STATES: { value: MatrixOrbState; label: string }[] = [
  { value: "idle", label: "Idle" },
  { value: "listening", label: "Listening" },
  { value: "thinking", label: "Thinking" },
]
const state = ref<MatrixOrbState>("listening")
</script>

<template>
  <div class="mo-demo">
    <MatrixOrb :state="state" :size="200" />
    <SegmentedControl
      v-model="state"
      class="mo-demo__switch"
      aria-label="Orb state"
      size="sm"
      variant="tray"
      :options="STATES"
    />
  </div>
</template>

<style>
.mo-demo { display: grid; justify-items: center; gap: 28px; }
.stage:has(.mo-demo) { height: 420px; }
.doc-card__preview .mo-demo { position: absolute; inset: 0px; place-content: center; }
.doc-card__preview .mo-demo__switch { display: none; }
</style>
