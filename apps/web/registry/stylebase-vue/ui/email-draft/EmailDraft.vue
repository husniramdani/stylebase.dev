<script lang="ts">
export type DraftContact = { name: string; email: string }

export type DraftTone = {
  id: string
  label: string
  body: (contact: DraftContact) => string
}

export type DraftEmail = {
  to: DraftContact
  body: string
  attachment: string | null
}

const defaultContacts: DraftContact[] = [
  { name: "Jonas Weber", email: "jonas@northwind.io" },
  { name: "Lena Hart", email: "lena@northwind.io" },
  { name: "Finance team", email: "billing@northwind.io" },
]

const first = (c: DraftContact) => c.name.trim().split(/\s+/)[0] ?? ""
// Two capitals from whole letters – emoji and stray spaces are skipped
const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .map((w) => w.match(/[\p{L}\p{N}]/u)?.[0] ?? "")
    .join("")
    .slice(0, 2)
    .toUpperCase()
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
// Without contacts there is no one to send to – the recipient button and Send step back
const NO_ONE: DraftContact = { name: "", email: "" }

const defaultTones: DraftTone[] = [
  {
    id: "friendly",
    label: "Friendly",
    body: (c) =>
      `Hi ${first(c)}, a heads-up that your Growth plan renews on October 9 for $8,900 a year. If you'd like to add seats or switch to monthly billing, you can review the quote here:`,
  },
  {
    id: "short",
    label: "Short",
    body: (c) =>
      `Hi ${first(c)}, your Growth plan renews on October 9 ($8,900/year). Quote for changes:`,
  },
  {
    id: "formal",
    label: "Formal",
    body: (c) =>
      `Dear ${c.name}, this is a reminder that your Growth subscription is scheduled to renew on October 9 at $8,900 per year. Should you wish to adjust seats or billing, please review the attached quote:`,
  },
]
</script>

<script setup lang="ts">
/*
 * Email Draft (Clean) – an agent-written email waiting for review, in a single self-contained component.
 * Clean style: no tray – one white card with hairline shadows. The record it's about (reference, status, amount)
 * heads the card; below it the email: recipient you can switch, an attachment you can remove, tone variants,
 * inline editing. The last row holds who wrote it, its state, Discard and Send.
 * Sending or discarding folds the email into a one-line receipt with Undo; only the content glides to its new height.
 * The styles are in the <style> block below, so no extra files are needed.
 */
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue"
import { Select, SelectContent, SelectItem, SelectTrigger } from "@ui-sdk/vue/select"

type Phase = "draft" | "sending" | "sent" | "discarded"

const props = withDefaults(
  defineProps<{
    /** Reference of the record, e.g. a subscription or invoice number */
    reference?: string
    /** Account or company under the reference */
    account?: string
    /** Amount shown on the right */
    amount?: string
    /** Status chip next to the reference */
    status?: string
    /** Who wrote the draft */
    agent?: string
    contacts?: DraftContact[]
    attachment?: string | null
    /** Text variants to switch between – the first one is shown first */
    tones?: DraftTone[]
    /** Label and target of the link appended to the email */
    link?: { label: string; href: string }
  }>(),
  {
    reference: "SUB-1182",
    account: "Northwind Logistics",
    amount: "$8,900",
    status: "Renews in 5 days",
    agent: "Renewal agent",
    contacts: () => defaultContacts,
    attachment: "Renewal-quote.pdf",
    tones: () => defaultTones,
    link: () => ({ label: "Review quote", href: "#" }),
  }
)

const emit = defineEmits<{
  /** After the short sending state, with the recipient, the text with the link and the attachment */
  send: [email: DraftEmail]
  discard: []
}>()

const to = ref<DraftContact>(props.contacts[0] ?? NO_ONE)
const file = ref<string | null>(props.attachment)
const tone = ref(props.tones[0]?.id ?? "")
// Edited text wins over the generated variant until the tone or recipient changes
const edited = ref<string | null>(null)
const editing = ref(false)
const menu = ref(false)
const phase = ref<Phase>("draft")
const toneKey = ref(0)
const inner = ref<HTMLDivElement | null>(null)
const root = ref<HTMLDivElement | null>(null)
const outer = ref<HTMLDivElement | null>(null)
const textRef = ref<HTMLTextAreaElement | null>(null)
const menuRef = ref<HTMLDivElement | null>(null)
const timers: number[] = []

const generated = computed(
  () => props.tones.find((t) => t.id === tone.value)?.body(to.value) ?? ""
)
const body = computed(() => edited.value ?? generated.value)
// Apple keyboards say ⌘, others Ctrl; a server render says ⌘ until the page loads
const mac = ref(true)
onMounted(() => {
  mac.value = /Mac|iP(hone|ad|od)/.test(navigator.platform)
})

// The outer box follows the inner box's height, with a transition after the first frame
let ro: ResizeObserver | undefined
let frame = 0
onMounted(() => {
  const o = outer.value
  const i = inner.value
  if (!o || !i) return
  const sync = () => {
    o.style.height = `${i.offsetHeight}px`
  }
  sync()
  ro = new ResizeObserver(sync)
  ro.observe(i)
  frame = requestAnimationFrame(() => o.setAttribute("data-smooth", ""))
})

// The recipient menu hangs off the "To" row, 26px in and 6px under it, where the CSS put it. UI SDK keeps it there: it
// doesn't flip or shift it, as before.
const row = {
  getBoundingClientRect: () => menuRef.value?.getBoundingClientRect() ?? new DOMRect(),
}
/** UI SDK keeps a popup on screen by flipping and shifting it; the recipient menu stays where the CSS puts it, as before */
const NO_COLLISION = -1e6
/** UI SDK's props for a part without its data-* attributes, which Stylebase doesn't use */
const bare = (attrs: Record<string, any>) =>
  Object.fromEntries(Object.entries(attrs).filter(([key]) => !key.startsWith("data-")))

function pickEmail(email: string | null) {
  const c = props.contacts.find((x) => x.email === email)
  if (c) pickContact(c)
}

onBeforeUnmount(() => {
  timers.forEach((t) => window.clearTimeout(t))
  ro?.disconnect()
  cancelAnimationFrame(frame)
})

// The edit field grows with its text
watch(
  [editing, body],
  () => {
    const el = textRef.value
    if (!el) return
    el.style.height = "auto"
    el.style.height = `${el.scrollHeight}px`
  },
  { flush: "post" }
)

function startEditing() {
  edited.value = body.value
  editing.value = true
  requestAnimationFrame(() => {
    const el = textRef.value
    if (el) {
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
    }
  })
}

function pickTone(id: string) {
  if (id === tone.value && edited.value === null) return
  tone.value = id
  edited.value = null
  editing.value = false
  toneKey.value++
}

function pickContact(c: DraftContact) {
  const was = to.value
  to.value = c
  menu.value = false
  // Keep manual edits, but follow the new name in the generated text – the full name first, then the first name alone
  const full = was.name.trim()
  const parts = [
    full && escape(full),
    first(was) && `(?<![\\p{L}\\p{N}_])${escape(first(was))}(?![\\p{L}\\p{N}_])`,
  ].filter(Boolean)
  // Whole words only, in any script – \b alone misses a name like "Ödön"
  if (edited.value !== null && parts.length)
    edited.value = edited.value.replace(new RegExp(parts.join("|"), "gu"), (m) =>
      m === full ? c.name.trim() : first(c)
    )
}

function send() {
  if (phase.value !== "draft" || !to.value.email) return
  editing.value = false
  phase.value = "sending"
  timers.push(
    window.setTimeout(() => {
      phase.value = "sent"
      emit("send", {
        to: to.value,
        body: `${body.value} ${props.link.label}: ${props.link.href}`,
        attachment: file.value,
      })
    }, 900)
  )
}

function discard() {
  editing.value = false
  phase.value = "discarded"
  emit("discard")
}

const undo = () => (phase.value = "draft")

function onEditKeydown(e: KeyboardEvent) {
  if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
    e.preventDefault()
    send()
  }
  if (e.key === "Escape") editing.value = false
}

const open = computed(() => phase.value === "draft" || phase.value === "sending")
const badge = computed(() =>
  phase.value === "sent"
    ? { text: "Sent", tone: "ok" }
    : phase.value === "discarded"
      ? { text: "Discarded", tone: "muted" }
      : { text: "Ready for review", tone: "ok" }
)

/** A button that goes away or turns off with the focus on it hands the focus to `to` (given its old parent), not the page */
function keepFocus(e: { target: EventTarget | null; relatedTarget: EventTarget | null }, to: (parent: HTMLElement | null) => HTMLElement | null | undefined) {
  const from = e.target as HTMLButtonElement
  const parent = from.parentElement
  // UI SDK decides where focus goes when the recipient menu closes
  if (e.relatedTarget || from.closest?.(".ui-edc__menu")) return
  queueMicrotask(() => {
    const at = document.activeElement
    if ((at && at !== document.body) || (from.isConnected && !from.disabled && !from.closest("[inert]"))) return
    to(parent)?.focus({ preventScroll: true })
  })
}
</script>

<template>
  <!-- Send keeps the focus while it sends (the draft goes inert), then the focus moves to Undo, and from Undo back to Send -->
  <div
    ref="root"
    class="ui-edc"
    :data-phase="phase"
    @focusout="keepFocus($event, () => root?.querySelector<HTMLElement>('.ui-edc__undo, .ui-edc__primary'))"
  >
    <!-- The record the email is about -->
    <div class="ui-edc__record">
      <div class="ui-edc__ref">
        <span class="ui-edc__id" :title="reference">{{ reference }}</span>
        <span v-if="status" class="ui-edc__status" dir="auto" :title="status">{{ status }}</span>
        <span class="ui-edc__amount">{{ amount }}</span>
      </div>
      <span class="ui-edc__account" dir="auto">{{ account }}</span>
    </div>

    <!-- Email ↔ receipt – only this part glides to its new height, the last row below always stays in view -->
    <div ref="outer" class="ui-edc__outer" :data-menu="menu ? '' : undefined">
      <div ref="inner">
        <div
          v-if="open"
          class="ui-edc__draft"
          :data-sending="phase === 'sending' ? '' : undefined"
          :inert="phase === 'sending'"
        >
          <div class="ui-edc__meta">
            <div ref="menuRef" class="ui-edc__to">
              <span class="ui-edc__label">To</span>
              <!-- UI SDK opens and closes the menu (a press outside, Escape), moves through it with the arrow keys and picks -->
              <Select
                v-if="to.email"
                :value="to.email"
                :open="menu"
                :loop="false"
                :modal="false"
                @value-change="pickEmail"
                @open-change="(next: boolean) => (menu = next)"
              >
                <SelectTrigger>
                  <template #render="{ props: part }">
                    <button
                      v-bind="{ ...bare(part), role: undefined, 'aria-controls': undefined, 'aria-labelledby': undefined }"
                      type="button"
                      class="ui-edc__recipient"
                      :title="`${to.name} <${to.email}>`"
                    >
                      <span class="ui-edc__name" dir="auto">{{ to.name }}</span>
                      <span class="ui-edc__email">{{ to.email }}</span>
                      <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="m8 10 4 4 4-4" />
                      </svg>
                    </button>
                  </template>
                </SelectTrigger>
                <SelectContent
                  :anchor="row"
                  side="bottom"
                  align="start"
                  :side-offset="6"
                  :align-offset="26"
                  :collision-padding="NO_COLLISION"
                >
                  <template #render="{ props: part }">
                    <ul
                      v-bind="{ ...bare(part), 'aria-orientation': undefined }"
                      class="ui-edc__menu"
                      aria-label="Recipient"
                    >
                      <li v-for="(c, i) in contacts" :key="`${c.email}-${i}`">
                        <SelectItem :value="c.email" :label="c.name">
                          <template #render="{ props: option }">
                            <button v-bind="bare(option)" type="button">
                              <span class="ui-edc__avatar" aria-hidden="true">{{ initials(c.name) }}</span>
                              <span class="ui-edc__menu-text" dir="auto">{{ c.name }}<small>{{ c.email }}</small></span>
                              <svg
                                v-if="c.email === to.email"
                                class="ui-edc__tick"
                                viewBox="0 0 24 24"
                                aria-hidden="true"
                              >
                                <path d="m6 12.5 4 4 8-9" />
                              </svg>
                            </button>
                          </template>
                        </SelectItem>
                      </li>
                    </ul>
                  </template>
                </SelectContent>
              </Select>
              <span v-else class="ui-edc__email">No recipient</span>
            </div>
            <span v-if="file" class="ui-edc__file">
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="m15.5 7.5-6.4 6.4a1.8 1.8 0 0 0 2.5 2.5l6.7-6.7a3.5 3.5 0 0 0-5-5l-6.9 6.9a5.2 5.2 0 0 0 7.4 7.4l6-6"
                />
              </svg>
              <span class="ui-edc__file-name" :title="file">{{ file }}</span>
              <button type="button" :aria-label="`Remove ${file}`" @click="file = null">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M7 7l10 10M17 7 7 17" />
                </svg>
              </button>
            </span>
            <button
              v-else-if="attachment"
              type="button"
              class="ui-edc__attach"
              @click="file = attachment"
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 6v12M6 12h12" />
              </svg>
              <!-- The same two text nodes as React, so the line is laid out the same to the pixel -->
              <span class="ui-edc__file-name" :title="attachment"><template
                v-for="(t, i) in ['Attach ', attachment]"
                :key="i"
              >{{ t }}</template></span>
            </button>
          </div>

          <div class="ui-edc__body">
            <!-- defaultValue follows the text too, as React's textarea does -->
            <textarea
              v-if="editing"
              ref="textRef"
              class="ui-edc__edit"
              dir="auto"
              :default-value.camel.prop="edited ?? ''"
              :value="edited ?? ''"
              aria-label="Email text"
              @input="edited = ($event.target as HTMLTextAreaElement).value"
              @keydown="onEditKeydown"
              @blur="editing = false"
            />
            <p
              v-else
              :key="toneKey"
              class="ui-edc__text"
              dir="auto"
              title="Click to edit"
              @click="startEditing"
            ><template v-for="(t, i) in [body, ' ']" :key="i">{{ t }}</template><a
              :href="link.href"
              @click.stop
            >{{ link.label }}</a></p>
          </div>

          <div class="ui-edc__tune">
            <div class="ui-edc__tones" role="group" aria-label="Tone">
              <button
                v-for="t in tones"
                :key="t.id"
                type="button"
                :aria-pressed="tone === t.id && edited === null"
                @click="pickTone(t.id)"
              >{{ t.label }}</button>
              <button
                type="button"
                class="ui-edc__edit-btn"
                :aria-pressed="editing"
                aria-label="Edit text"
                @click="startEditing"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M14.5 5.5 18.5 9.5M5 19l1-4L15.5 5.5l4 4L10 19l-5 0Z" />
                </svg>
              </button>
            </div>
            <span class="ui-edc__hint">{{ mac ? "⌘" : "Ctrl" }} Enter to send</span>
          </div>
        </div>
        <div v-else class="ui-edc__receipt" role="status">
          <span
            class="ui-edc__receipt-icon"
            :data-tone="phase === 'sent' ? 'ok' : 'muted'"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path v-if="phase === 'sent'" d="m6 12.5 4 4 8-9" />
              <path v-else d="M7 7l10 10M17 7 7 17" />
            </svg>
          </span>
          <span class="ui-edc__receipt-text">
            <template v-if="phase === 'sent'">Sent to <b dir="auto">{{ to.name }}</b><template v-if="file">{{ ` with ${file}` }}</template></template>
            <template v-else>Draft discarded</template>
          </span>
          <button type="button" class="ui-edc__undo" @click="undo">Undo</button>
        </div>
      </div>
    </div>

    <!-- The last row of the card: who wrote it, its state, and the decision -->
    <div class="ui-edc__foot">
      <span class="ui-edc__agent" :title="agent">{{ agent }}</span>
      <span :key="badge.text" class="ui-edc__badge" :data-tone="badge.tone">{{ badge.text }}</span>
      <div v-if="open" class="ui-edc__buttons">
        <button
          type="button"
          class="ui-edc__secondary"
          :disabled="phase === 'sending'"
          @click="discard"
        >Discard</button>
        <button
          type="button"
          class="ui-edc__primary"
          :disabled="!to.email"
          :aria-disabled="phase === 'sending' || undefined"
          @click="send"
        >
          <template v-if="phase === 'sending'"><span class="ui-edc__spinner" aria-hidden="true" />Sending</template>
          <template v-else>Send email</template>
        </button>
      </div>
    </div>
  </div>
</template>

<style>
/* Colors and motion as variables – override them on .ui-edc */
.ui-edc {
  --ui-edc-card: #ffffff;
  --ui-edc-strong: #000000;
  --ui-edc-ink: var(--sb-main, rgba(1, 1, 1, 0.88));
  --ui-edc-text: var(--sb-muted, rgba(0, 0, 0, 0.61));
  --ui-edc-muted: var(--sb-muted, rgba(1, 1, 1, 0.45));
  --ui-edc-faint: var(--sb-placeholder, rgba(0, 0, 0, 0.27));
  --ui-edc-icon: var(--sb-muted, rgba(0, 0, 0, 0.447));
  --ui-edc-line: var(--sb-border, rgba(0, 0, 0, 0.06));
  --ui-edc-fill: rgba(0, 0, 0, 0.06);
  --ui-edc-wash: var(--sb-subtle, rgba(1, 1, 1, 0.03));
  --ui-edc-solid: var(--sb-primary, rgba(1, 1, 1, 0.88));
  --ui-edc-on-solid: var(--sb-on-primary, #fcfcfc);
  --ui-edc-accent: rgba(0, 96, 226, 0.765);
  --ui-edc-ok: var(--sb-success, #1f8c50);
  --ui-edc-ok-bg: color-mix(in srgb, var(--sb-green, #61ca89) 8%, transparent);
  --ui-edc-warn: #b48906;
  --ui-edc-warn-bg: color-mix(in srgb, var(--sb-amber, #e7ae01) 12%, transparent);
  /* Strokes are shadows: a 0.5px hairline plus a soft lift */
  --ui-edc-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.06), 0 1px 1px -1px rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  --ui-edc-shadow-pop: var(--sb-shadow-popover, 0 0 0 0.5px rgba(0, 0, 0, 0.08), 0 12px 28px -10px rgba(0, 0, 0, 0.16), 0 1px 2px 0 rgba(0, 0, 0, 0.05));
  --ui-edc-focus: var(--sb-focus, rgba(1, 98, 228, 0.7));
  --ui-edc-ease: var(--sb-ease, cubic-bezier(0.22, 1, 0.36, 1));
  position: relative;
  box-sizing: border-box;
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 480px;
  border-radius: var(--sb-radius-lg, 10px);
  background: var(--sb-surface, var(--ui-edc-card));
  box-shadow: var(--sb-shadow-card, var(--ui-edc-shadow));
  font-family: var(--sb-font, "Inter", "InterVariable", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif);
  font-size: 13px;
  line-height: 20px;
  font-weight: 400;
  color: var(--ui-edc-ink);
  -webkit-font-smoothing: antialiased;
}
.ui-edc *, .ui-edc *::before, .ui-edc *::after { box-sizing: border-box; }
:where(.ui-edc) button {
  appearance: none;
  margin: 0;
  padding: 0;
  border: 0;
  background: none;
  font: inherit;
  color: inherit;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
}
.ui-edc button:focus-visible, .ui-edc a:focus-visible { outline: 2px solid var(--ui-edc-focus); outline-offset: 2px; }
:where(.ui-edc) svg {
  display: block;
  width: 16px;
  height: 16px;
  flex: none;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  stroke-linecap: round;
  stroke-linejoin: round;
}

/* ---------- The record, heading the card ---------- */

.ui-edc__record { display: grid; padding: 12px 16px; border-bottom: 0.5px solid var(--ui-edc-line); }
.ui-edc__ref { display: flex; align-items: center; gap: 8px; min-width: 0; }
/* The status gives way first, then the reference – the amount never does */
.ui-edc__id { flex: 0 1 auto; min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: 15px; font-weight: 500; line-height: 24px; color: var(--ui-edc-strong); }
.ui-edc__status {
  flex: 0 100 auto;
  min-width: 0;
  overflow: hidden;
  padding: 2px 6px;
  border-radius: var(--sb-radius-sm, 5px);
  background: var(--ui-edc-warn-bg);
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  color: var(--ui-edc-warn);
  white-space: nowrap;
  text-overflow: ellipsis;
}
.ui-edc__amount {
  flex: none;
  margin-left: auto;
  font-size: 15px;
  font-weight: 500;
  line-height: 24px;
  font-variant-numeric: tabular-nums;
  color: var(--ui-edc-strong);
}
.ui-edc__account { overflow-wrap: anywhere; font-size: 12px; line-height: 16px; color: var(--ui-edc-text); }

/* ---------- The email: only this part changes height ---------- */

.ui-edc__outer { position: relative; overflow: hidden; overflow: clip; }
/* The recipient menu may reach out of the card while it's open – the height doesn't move then */
.ui-edc__outer[data-menu] { overflow: visible; z-index: 2; }
.ui-edc__outer[data-smooth] { transition: height 360ms var(--ui-edc-ease); }

.ui-edc__draft { animation: ui-edc-in 320ms var(--ui-edc-ease) both; transition: opacity 220ms ease; }
.ui-edc__draft[data-sending] { opacity: 0.6; pointer-events: none; }

.ui-edc__meta {
  display: flex;
  min-width: 0;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px 10px 16px;
  border-bottom: 0.5px solid var(--ui-edc-line);
}
.ui-edc__to { position: relative; display: flex; align-items: center; gap: 8px; min-width: 0; }
.ui-edc__label { flex: none; font-size: 13px; color: var(--ui-edc-muted); }
/* Recipient: the button-switch look – a hairline, the address in gray */
.ui-edc__recipient {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  height: 28px;
  padding: 0 6px 0 10px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  box-shadow: inset 0 0 0 0.5px var(--ui-edc-line);
  font-size: 13px;
  font-weight: 500;
  white-space: nowrap;
  color: var(--ui-edc-ink);
  transition: background-color 160ms ease;
}
.ui-edc__recipient:hover,
.ui-edc__recipient[aria-expanded="true"] { background: var(--ui-edc-wash); }
/* A long name shortens; the address gives way before it */
.ui-edc__name { flex: 0 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.ui-edc__email { flex: 0 100 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; font-weight: 400; color: var(--ui-edc-muted); }
.ui-edc__recipient svg { color: var(--ui-edc-icon); transition: transform 220ms var(--ui-edc-ease); }
.ui-edc__recipient[aria-expanded="true"] svg { transform: rotate(180deg); }

/* Recipient menu: a white popover */
.ui-edc__menu {
  position: absolute;
  top: calc(100% + 6px);
  left: 26px;
  z-index: 5;
  display: grid;
  gap: 2px;
  width: 260px;
  max-width: calc(100cqw - 40px);
  max-height: 288px;
  overflow-y: auto;
  overscroll-behavior: contain;
  margin: 0;
  padding: 4px;
  list-style: none;
  border-radius: var(--sb-radius-lg, 10px);
  background: var(--sb-overlay, var(--ui-edc-card));
  box-shadow: var(--ui-edc-shadow-pop);
  animation: ui-edc-menu 200ms var(--ui-edc-ease) both;
  transform-origin: top left;
}
.ui-edc__menu button {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 6px 8px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  text-align: left;
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-edc-ink);
}
.ui-edc__menu button:hover { background: var(--ui-edc-fill); }
.ui-edc__avatar {
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  flex: none;
  border-radius: 6px;
  background: var(--ui-edc-fill);
  font-size: 10px;
  font-weight: 500;
  letter-spacing: 0.5px;
  color: var(--ui-edc-text);
}
.ui-edc__menu-text { display: grid; flex: 1; min-width: 0; overflow-wrap: anywhere; }
.ui-edc__menu-text small { overflow: hidden; font-size: 12px; line-height: 16px; white-space: nowrap; text-overflow: ellipsis; color: var(--ui-edc-muted); }
.ui-edc__tick { color: var(--ui-edc-accent); stroke-width: 1.8; }

/* Attachment */
.ui-edc__file {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  font-size: 13px;
  white-space: nowrap;
  color: var(--ui-edc-text);
}
.ui-edc__file > svg { color: var(--ui-edc-icon); }
.ui-edc__file-name { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.ui-edc__file button {
  display: grid;
  place-items: center;
  flex: none;
  width: 24px;
  height: 24px;
  margin-left: -2px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  color: var(--ui-edc-icon);
  transition: background-color 160ms ease, color 160ms ease;
}
.ui-edc__file button svg { width: 14px; height: 14px; }
.ui-edc__file button:hover { background: var(--ui-edc-wash); color: var(--ui-edc-ink); }
.ui-edc__attach {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  height: 28px;
  padding: 0 8px 0 6px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  font-size: 13px;
  white-space: nowrap;
  color: var(--ui-edc-text);
  transition: background-color 160ms ease, color 160ms ease;
  animation: ui-edc-fade 220ms ease both;
}
.ui-edc__attach svg { color: var(--ui-edc-icon); }
.ui-edc__attach:hover { background: var(--ui-edc-wash); color: var(--ui-edc-ink); }

/* Body */
.ui-edc__body { padding: 14px 16px 2px; }
.ui-edc__text {
  margin: -4px -6px;
  padding: 4px 6px;
  border-radius: calc(var(--sb-radius, 7px) - 1px);
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-edc-ink);
  white-space: pre-line;
  overflow-wrap: anywhere;
  cursor: text;
  transition: background-color 160ms ease;
  animation: ui-edc-fade 280ms ease both;
}
.ui-edc__text:hover { background: var(--ui-edc-wash); }
.ui-edc__text a {
  color: var(--ui-edc-strong);
  font-weight: 500;
  text-decoration: underline;
  text-decoration-color: var(--ui-edc-faint);
  text-decoration-thickness: 1px;
  text-underline-offset: 3px;
  transition: text-decoration-color 160ms ease;
}
.ui-edc__text a:hover { text-decoration-color: currentColor; }
.ui-edc__edit {
  display: block;
  width: calc(100% + 12px);
  margin: -4px -6px;
  padding: 4px 6px;
  border: 0;
  border-radius: calc(var(--sb-radius, 7px) - 1px);
  background: var(--ui-edc-wash);
  box-shadow: inset 0 0 0 0.5px var(--ui-edc-line);
  outline: none;
  resize: none;
  overflow: hidden;
  font: inherit;
  font-size: 13px;
  line-height: 20px;
  color: var(--ui-edc-strong);
  caret-color: var(--ui-edc-accent);
}

/* Tones and the pencil */
.ui-edc__tune {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 12px 14px 16px;
}
.ui-edc__tones { display: flex; flex-wrap: wrap; align-items: center; gap: 4px; min-width: 0; }
.ui-edc__tones button {
  display: inline-flex;
  align-items: center;
  height: 28px;
  padding: 4px 10px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  box-shadow: inset 0 0 0 0.5px var(--ui-edc-line);
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  white-space: nowrap;
  color: var(--ui-edc-text);
  transition: background-color 160ms ease, color 160ms ease;
}
.ui-edc__tones button:hover { background: var(--ui-edc-wash); color: var(--ui-edc-ink); }
.ui-edc__tones button[aria-pressed="true"] { background: var(--ui-edc-fill); color: var(--ui-edc-ink); }
/* Edit: a ghost icon button */
.ui-edc__tones .ui-edc__edit-btn {
  justify-content: center;
  width: 28px;
  margin-left: 4px;
  padding: 0;
  box-shadow: none;
  color: var(--ui-edc-icon);
}
.ui-edc__tones .ui-edc__edit-btn:hover { color: var(--ui-edc-ink); }
.ui-edc__tones .ui-edc__edit-btn[aria-pressed="true"] { background: var(--ui-edc-fill); color: var(--ui-edc-ink); }
.ui-edc__hint { flex: none; font-size: 12px; line-height: 16px; white-space: nowrap; color: var(--ui-edc-faint); }

/* ---------- Receipt after send / discard ---------- */

.ui-edc__receipt {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 12px 12px 16px;
  font-size: 13px;
  color: var(--ui-edc-text);
  animation: ui-edc-in 320ms var(--ui-edc-ease) both;
}
.ui-edc__receipt b { font-weight: 500; color: var(--ui-edc-strong); }
.ui-edc__receipt-icon {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  flex: none;
  border-radius: 6px;
  background: var(--ui-edc-fill);
  color: var(--ui-edc-icon);
}
.ui-edc__receipt-icon[data-tone="ok"] { background: var(--ui-edc-ok-bg); color: var(--ui-edc-ok); }
.ui-edc__receipt-icon svg { width: 14px; height: 14px; stroke-width: 2; }
.ui-edc__receipt-text { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ui-edc__undo {
  flex: none;
  height: 28px;
  padding: 0 10px;
  border-radius: calc(var(--sb-radius-sm, 5px) + 1px);
  font-size: 13px;
  font-weight: 500;
  color: var(--ui-edc-ink);
  transition: background-color 160ms ease;
}
.ui-edc__undo:hover { background: var(--ui-edc-wash); }

/* ---------- The last row ---------- */

/* Discard and Send drop to their own row when the row runs out of room */
.ui-edc__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  min-height: 48px;
  padding: 10px 10px 10px 16px;
  border-top: 0.5px solid var(--ui-edc-line);
}
.ui-edc__agent { min-width: 0; overflow: hidden; font-size: 13px; white-space: nowrap; text-overflow: ellipsis; color: var(--ui-edc-ink); }
.ui-edc__badge {
  flex: none;
  padding: 2px 6px;
  border-radius: var(--sb-radius-sm, 5px);
  font-size: 12px;
  font-weight: 500;
  line-height: 16px;
  white-space: nowrap;
  animation: ui-edc-fade 260ms ease both;
}
.ui-edc__badge[data-tone="ok"] { background: var(--ui-edc-ok-bg); color: var(--ui-edc-ok); }
.ui-edc__badge[data-tone="muted"] { background: var(--ui-edc-fill); color: var(--ui-edc-text); }
.ui-edc__buttons { display: flex; flex: none; gap: 8px; margin-left: auto; }
.ui-edc__secondary,
.ui-edc__primary {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 28px;
  padding: 0 10px;
  border-radius: calc(var(--sb-radius, 7px) - 1px);
  font-size: 13px;
  font-weight: 500;
  line-height: 20px;
  white-space: nowrap;
  transition: background-color 160ms ease, box-shadow 160ms ease, transform 160ms var(--ui-edc-ease);
}
/* Discard: white with the card's hairline shadow */
.ui-edc__secondary { background: var(--ui-edc-card); box-shadow: var(--ui-edc-shadow); color: var(--ui-edc-strong); }
.ui-edc__secondary:hover:not(:disabled, [aria-disabled="true"]) { background: linear-gradient(var(--ui-edc-wash), var(--ui-edc-wash)), var(--ui-edc-card); }
/* Send: the dark chip */
.ui-edc__primary { background: var(--ui-edc-solid); color: var(--ui-edc-on-solid); }
.ui-edc__primary:hover:not(:disabled, [aria-disabled="true"]) { background: var(--ui-edc-strong); }
.ui-edc__secondary:disabled, .ui-edc__primary:is(:disabled, [aria-disabled="true"]) { cursor: default; }
.ui-edc__secondary:not(:disabled):active, .ui-edc__primary:not(:disabled, [aria-disabled="true"]):active { transform: scale(0.97); }
.ui-edc__spinner {
  width: 12px;
  height: 12px;
  border: 1.5px solid color-mix(in srgb, var(--ui-edc-on-solid) 30%, transparent);
  border-top-color: var(--ui-edc-on-solid);
  border-radius: 50%;
  animation: ui-edc-spin 700ms linear infinite;
}

@keyframes ui-edc-in { from { opacity: 0; transform: translateY(4px); } }
@keyframes ui-edc-fade { from { opacity: 0; } }
@keyframes ui-edc-menu { from { opacity: 0; transform: scale(0.97) translateY(-4px); } }
@keyframes ui-edc-spin { to { transform: rotate(360deg); } }

/* Narrow containers (phones): the address, hint and author step back */
@container (max-width: 440px) {
  .ui-edc__email, .ui-edc__hint { display: none; }
}
@container (max-width: 380px) {
  .ui-edc__record { padding: 12px 14px; }
  .ui-edc__meta, .ui-edc__tune, .ui-edc__receipt, .ui-edc__foot { padding-left: 14px; }
  .ui-edc__body { padding-left: 14px; padding-right: 14px; }
  .ui-edc[data-phase="draft"] .ui-edc__agent,
  .ui-edc[data-phase="sending"] .ui-edc__agent { display: none; }
  .ui-edc__tones { gap: 2px; }
  .ui-edc__tones button { padding: 4px 8px; }
  .ui-edc__tones .ui-edc__edit-btn { margin-left: 2px; }
}
/* Touch screens: taller hit targets */
@media (pointer: coarse) {
  .ui-edc__recipient, .ui-edc__tones button, .ui-edc__secondary, .ui-edc__primary, .ui-edc__undo, .ui-edc__attach { height: 34px; }
  .ui-edc__tones .ui-edc__edit-btn { width: 34px; }
  .ui-edc__file button { width: 30px; height: 30px; }
  /* 48px rows in the recipient list, and tone buttons 8px apart, so each has a 48px target without overlap */
  .ui-edc__menu button { padding: 14px 8px; }
  .ui-edc__tones { gap: 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .ui-edc__outer[data-smooth] { transition: none; }
  .ui-edc__draft, .ui-edc__receipt, .ui-edc__text, .ui-edc__badge, .ui-edc__menu, .ui-edc__attach { animation: none; }
}

/* Text fields: no focus box while typing – also against global :focus-visible rules of the host page */
.ui-edc input:not([type="checkbox"]):not([type="radio"]):focus-visible,
.ui-edc textarea:focus-visible,
.ui-edc [contenteditable]:focus-visible { outline: none; }

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> */
:where(.dark, [data-theme="dark"]) .ui-edc {
  --ui-edc-card: #1c1c1e;
  --ui-edc-strong: #ffffff;
  --ui-edc-ink: var(--sb-main, rgba(254, 254, 254, 0.9));
  --ui-edc-text: var(--sb-muted, rgba(255, 255, 255, 0.62));
  --ui-edc-muted: var(--sb-muted, rgba(254, 254, 254, 0.46));
  --ui-edc-faint: var(--sb-placeholder, rgba(254, 254, 254, 0.3));
  --ui-edc-icon: var(--sb-muted, rgba(255, 255, 255, 0.5));
  --ui-edc-line: var(--sb-border, rgba(255, 255, 255, 0.08));
  --ui-edc-fill: rgba(255, 255, 255, 0.08);
  --ui-edc-wash: var(--sb-subtle, rgba(253, 253, 253, 0.04));
  --ui-edc-solid: var(--sb-primary, rgba(255, 255, 255, 0.92));
  --ui-edc-on-solid: var(--sb-on-primary, #18181a);
  --ui-edc-accent: var(--sb-blue, #50b2fd);
  --ui-edc-ok: var(--sb-green, #61ca89);
  --ui-edc-ok-bg: color-mix(in srgb, var(--sb-green, #7ecda0) 14%, transparent);
  --ui-edc-warn: var(--sb-amber, #e4c44e);
  --ui-edc-warn-bg: color-mix(in srgb, var(--sb-amber, #e4c44e) 14%, transparent);
  --ui-edc-shadow: 0 0 0 0.5px rgba(255, 255, 255, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.4);
  --ui-edc-shadow-pop: var(--sb-shadow-popover, 0 0 0 0.5px rgba(255, 255, 255, 0.12), 0 12px 28px -10px rgba(0, 0, 0, 0.6));
  --ui-edc-focus: var(--sb-focus, rgba(78, 140, 253, 0.8));
}
:where(.dark, [data-theme="dark"]) .ui-edc__primary:hover:not(:disabled, [aria-disabled="true"]) { background: #ffffff; }
</style>
