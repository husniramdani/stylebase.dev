<!--
  The preview: the orb listening, with a switch under it for its three states.
  The components overview card shows the orb alone.
  Mirrors src/demos/matrix-orb.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { MatrixOrb, type MatrixOrbState } from "../../../registry/stylebase-svelte/ui/matrix-orb/index.js";
  import { SegmentedControl } from "../../../registry/stylebase-svelte/ui/segmented-control/index.js";

  const STATES: { value: MatrixOrbState; label: string }[] = [
    { value: "idle", label: "Idle" },
    { value: "listening", label: "Listening" },
    { value: "thinking", label: "Thinking" },
  ];
  let state = $state<MatrixOrbState>("listening");
</script>

<div class="mo-demo">
  <MatrixOrb {state} size={200} />
  <SegmentedControl
    class="mo-demo__switch"
    aria-label="Orb state"
    size="sm"
    variant="tray"
    options={STATES}
    bind:value={state}
  />
</div>

<style>:global {
.mo-demo { display: grid; justify-items: center; gap: 28px; }
.stage:has(.mo-demo) { height: 420px; }
.doc-card__preview .mo-demo { position: absolute; inset: 0px; place-content: center; }
.doc-card__preview .mo-demo__switch { display: none; }
}</style>
