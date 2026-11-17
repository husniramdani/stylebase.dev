<script setup lang="ts">
import {
  defineComponent,
  h,
  onBeforeUnmount,
  onMounted,
  ref,
  type FunctionalComponent,
} from "vue"

import { Button } from "../../../registry/stylebase-vue/ui/button"

// The preview: three labelled rows (styles, icons and sizes, feedback and states).
// Copy buttons flash "Copied", the upload button shows its loading state, then a check.

const icon =
  (paths: string[], width = 1.6): FunctionalComponent =>
  () =>
    h(
      "svg",
      {
        viewBox: "0 0 24 24",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": width,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      paths.map((d) => h("path", { d }))
    )

const I = {
  Upload: icon([
    "M16.5 7.5S13.19 3 12 3 7.5 7.5 7.5 7.5M12 4v11",
    "M3 16.5v1.5A3 3 0 0 0 6 21h12a3 3 0 0 0 3-3v-1.5",
  ]),
  Send: icon(["M12 5.5V19", "M18 11s-4.42-6-6-6-6 6-6 6"]),
  Trash: icon([
    "m19.5 5.5-.62 10.03c-.16 2.56-.24 3.84-.88 4.76a4 4 0 0 1-1.2 1.13C15.84 22 14.56 22 12 22s-3.86 0-4.82-.59a4 4 0 0 1-1.2-1.13c-.64-.92-.72-2.2-.88-4.76L4.5 5.5",
    "M3 5.5h18M16.06 5.5l-.69-1.41c-.45-.94-.68-1.4-1.07-1.7a2 2 0 0 0-.27-.17C13.6 2 13.07 2 12.03 2c-1.06 0-1.6 0-2.04.23a2 2 0 0 0-.27.18c-.4.3-.62.79-1.06 1.76L8.05 5.5M9.5 16.5v-6M14.5 16.5v-6",
  ]),
  Plus: icon(["M12 4v16M20 12H4"]),
  Arrow: icon(["M18.5 12H5", "M13 18s6-4.42 6-6-6-6-6-6"]),
  Dots: icon(["M6 12h.01M12 12h.01M18 12h.01"], 2.5),
  Copy: icon([
    "M7.5 14.5c0-3.3 0-4.95 1.03-5.97C9.55 7.5 11.2 7.5 14.5 7.5s4.95 0 5.97 1.03c1.03 1.02 1.03 2.67 1.03 5.97s0 4.95-1.03 5.97c-1.02 1.03-2.67 1.03-5.97 1.03s-4.95 0-5.97-1.03C7.5 19.45 7.5 17.8 7.5 14.5Z",
    "M7.5 16.5c-1.4 0-2.1 0-2.66-.2a3 3 0 0 1-2.14-2.14c-.2-.57-.2-1.27-.2-2.66v-2c0-3.3 0-4.95 1.03-5.97C4.55 2.5 6.2 2.5 9.5 2.5h2c1.4 0 2.1 0 2.66.2a3 3 0 0 1 2.14 2.14c.2.57.2 1.27.2 2.66",
  ]),
  Check: icon(["M5 14l3.5 3.5L19 6.5"]),
}

/** Holds the width of the button it wraps, so a shorter label never shifts its neighbours */
const Slot = defineComponent({
  props: { lock: { type: Boolean, default: true } },
  setup(props, { slots }) {
    const el = ref<HTMLSpanElement | null>(null)
    let observer: ResizeObserver | undefined
    onMounted(() => {
      const slot = el.value
      const button = slot?.firstElementChild
      if (!props.lock || !slot || !button) return
      let max = 0
      const fit = () => {
        const width = button.getBoundingClientRect().width
        if (width > max) slot.style.minWidth = `${(max = width)}px`
      }
      fit()
      observer = new ResizeObserver(fit)
      observer.observe(button)
    })
    onBeforeUnmount(() => observer?.disconnect())
    return () =>
      h("span", { class: "button-demo__slot", ref: el }, slots.default?.())
  },
})

/** true for `ms` after each call */
function useFlash(ms: number) {
  const on = ref(false)
  let timer: number | undefined
  onBeforeUnmount(() => clearTimeout(timer))
  const flash = () => {
    clearTimeout(timer)
    on.value = true
    timer = window.setTimeout(() => (on.value = false), ms)
  }
  return [on, flash] as const
}

const [linkCopied, copyLink] = useFlash(1600)
const [copied, copy] = useFlash(1600)
const upload = ref<"idle" | "loading" | "done">("idle")
let timer: number | undefined
onBeforeUnmount(() => clearTimeout(timer))

const startUpload = () => {
  upload.value = "loading"
  timer = window.setTimeout(() => (upload.value = "done"), 1800)
}
const status = () =>
  upload.value === "loading"
    ? "Uploading…"
    : upload.value === "done"
      ? "Upload complete"
      : " "

function copyHref() {
  navigator.clipboard?.writeText(location.href).catch(() => {})
  copyLink()
}
</script>

<template>
  <div class="button-demo">
    <div class="button-demo__row button-demo__compact">
      <Slot :lock="false">
        <Button variant="ghost">Cancel</Button>
      </Slot>
      <Slot :lock="false">
        <Button variant="secondary">
          <template #icon><I.Upload /></template>
          Upload
        </Button>
      </Slot>
      <Slot :lock="false">
        <Button>
          Send
          <template #icon-right><I.Send /></template>
        </Button>
      </Slot>
    </div>
    <div class="button-demo__showcase">
      <section>
        <h4>Styles</h4>
        <div class="button-demo__row">
          <Slot>
            <Button>Save changes</Button>
          </Slot>
          <Slot>
            <Button variant="secondary">Secondary</Button>
          </Slot>
          <Slot>
            <Button variant="ghost">Ghost</Button>
          </Slot>
          <Slot>
            <Button variant="destructive">
              <template #icon><I.Trash /></template>
              Delete
            </Button>
          </Slot>
        </div>
      </section>
      <section>
        <h4>Icons and sizes</h4>
        <div class="button-demo__row">
          <Slot>
            <Button variant="secondary" size="sm">
              <template #icon><I.Plus /></template>
              Add item
            </Button>
          </Slot>
          <Slot>
            <Button>
              Continue
              <template #icon-right><I.Arrow /></template>
            </Button>
          </Slot>
          <Slot>
            <Button variant="ghost" aria-label="More options">
              <template #icon><I.Dots /></template>
            </Button>
          </Slot>
          <Slot>
            <Button variant="secondary" size="lg">Large</Button>
          </Slot>
        </div>
      </section>
      <section>
        <h4>Feedback and states</h4>
        <div class="button-demo__row">
          <Slot>
            <Button variant="secondary" @click="copyHref">
              <template #icon>
                <I.Check v-if="linkCopied" />
                <I.Copy v-else />
              </template>
              {{ linkCopied ? "Copied" : "Copy link" }}
            </Button>
          </Slot>
          <Slot>
            <Button
              variant="secondary"
              :aria-label="copied ? 'Copied' : 'Copy'"
              @click="copy"
            >
              <template #icon>
                <I.Check v-if="copied" />
                <I.Copy v-else />
              </template>
            </Button>
          </Slot>
          <Slot>
            <Button
              variant="secondary"
              :loading="upload === 'loading'"
              @click="startUpload"
            >
              <template #icon>
                <I.Check v-if="upload === 'done'" />
                <I.Upload v-else />
              </template>
              Upload file
            </Button>
          </Slot>
          <Slot>
            <Button variant="secondary" disabled>Disabled</Button>
          </Slot>
        </div>
        <p class="button-demo__status" aria-live="polite">{{ status() }}</p>
      </section>
    </div>
  </div>
</template>

<style>
.button-demo { --text-muted: var(--doc-muted); place-items: center; display: grid; }
.button-demo__row { flex-wrap: wrap; justify-content: center; align-items: center; gap: 10px; display: flex; }
.button-demo__compact { display: none; }
.button-demo__showcase { text-align: center; gap: 22px; display: grid; }
.button-demo__showcase section { gap: 10px; display: grid; }
.button-demo__showcase h4 { color: var(--text-muted); margin: 0px; font-size: 13px; font-weight: 400; }
.button-demo__status { min-height: 1.4em; color: var(--text-muted); margin: 4px 0px 0px; font-size: 13px; }
.doc-card__preview .button-demo__showcase { display: none; }
.doc-card__preview .button-demo__compact { flex-wrap: nowrap; gap: 6px; display: flex; }
.doc-card__preview .button-demo .ui-button { --h: 32px; --px: 12px; --gap: 6px; --fs: 13px; --icon: 16px; --radius: 10px; }
.button-demo__slot { justify-content: center; display: inline-flex; }
.stage .button-demo .ui-buttonc { zoom: 1.15; }
</style>
