<!--
  The preview: three labelled rows (styles, icons and sizes, feedback and states).
  Copy buttons flash "Copied", the upload button shows its loading state, then a check.
  Mirrors src/demos/button.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import type { Attachment } from "svelte/attachments";

  import { Button } from "../../../registry/stylebase-svelte/ui/button/index.js";

  /** Holds the width of the button it wraps, so a shorter label never shifts its neighbours */
  const lock: Attachment<HTMLElement> = (slot) => {
    const button = slot.firstElementChild;
    if (!button) return;
    let max = 0;
    const fit = () => {
      const width = button.getBoundingClientRect().width;
      if (width > max) slot.style.minWidth = `${(max = width)}px`;
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(button);
    return () => observer.disconnect();
  };

  /** true for `ms` after each call */
  function flash(ms: number) {
    let on = $state(false);
    let timer: number | undefined;
    $effect(() => () => clearTimeout(timer));
    return {
      get on() {
        return on;
      },
      fire() {
        clearTimeout(timer);
        on = true;
        timer = window.setTimeout(() => (on = false), ms);
      },
    };
  }

  const linkCopied = flash(1600);
  const copied = flash(1600);
  let upload = $state<"idle" | "loading" | "done">("idle");
  let timer: number | undefined;
  $effect(() => () => clearTimeout(timer));

  const startUpload = () => {
    upload = "loading";
    timer = window.setTimeout(() => (upload = "done"), 1800);
  };
  const status = $derived(upload === "loading" ? "Uploading…" : upload === "done" ? "Upload complete" : " ");
</script>

{#snippet Upload()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M16.5 7.5S13.19 3 12 3 7.5 7.5 7.5 7.5M12 4v11" />
    <path d="M3 16.5v1.5A3 3 0 0 0 6 21h12a3 3 0 0 0 3-3v-1.5" />
  </svg>
{/snippet}
{#snippet Send()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 5.5V19" />
    <path d="M18 11s-4.42-6-6-6-6 6-6 6" />
  </svg>
{/snippet}
{#snippet Trash()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="m19.5 5.5-.62 10.03c-.16 2.56-.24 3.84-.88 4.76a4 4 0 0 1-1.2 1.13C15.84 22 14.56 22 12 22s-3.86 0-4.82-.59a4 4 0 0 1-1.2-1.13c-.64-.92-.72-2.2-.88-4.76L4.5 5.5" />
    <path d="M3 5.5h18M16.06 5.5l-.69-1.41c-.45-.94-.68-1.4-1.07-1.7a2 2 0 0 0-.27-.17C13.6 2 13.07 2 12.03 2c-1.06 0-1.6 0-2.04.23a2 2 0 0 0-.27.18c-.4.3-.62.79-1.06 1.76L8.05 5.5M9.5 16.5v-6M14.5 16.5v-6" />
  </svg>
{/snippet}
{#snippet Plus()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M12 4v16M20 12H4" />
  </svg>
{/snippet}
{#snippet Arrow()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M18.5 12H5" />
    <path d="M13 18s6-4.42 6-6-6-6-6-6" />
  </svg>
{/snippet}
{#snippet Dots()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
    <path d="M6 12h.01M12 12h.01M18 12h.01" />
  </svg>
{/snippet}
{#snippet Copy()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M7.5 14.5c0-3.3 0-4.95 1.03-5.97C9.55 7.5 11.2 7.5 14.5 7.5s4.95 0 5.97 1.03c1.03 1.02 1.03 2.67 1.03 5.97s0 4.95-1.03 5.97c-1.02 1.03-2.67 1.03-5.97 1.03s-4.95 0-5.97-1.03C7.5 19.45 7.5 17.8 7.5 14.5Z" />
    <path d="M7.5 16.5c-1.4 0-2.1 0-2.66-.2a3 3 0 0 1-2.14-2.14c-.2-.57-.2-1.27-.2-2.66v-2c0-3.3 0-4.95 1.03-5.97C4.55 2.5 6.2 2.5 9.5 2.5h2c1.4 0 2.1 0 2.66.2a3 3 0 0 1 2.14 2.14c.2.57.2 1.27.2 2.66" />
  </svg>
{/snippet}
{#snippet Check()}
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">
    <path d="M5 14l3.5 3.5L19 6.5" />
  </svg>
{/snippet}

<div class="button-demo">
  <div class="button-demo__row button-demo__compact">
    <span class="button-demo__slot"><Button variant="ghost">Cancel</Button></span>
    <span class="button-demo__slot"><Button variant="secondary" icon={Upload}>Upload</Button></span>
    <span class="button-demo__slot"><Button iconRight={Send}>Send</Button></span>
  </div>
  <div class="button-demo__showcase">
    <section>
      <h4>Styles</h4>
      <div class="button-demo__row">
        <span class="button-demo__slot" {@attach lock}><Button>Save changes</Button></span>
        <span class="button-demo__slot" {@attach lock}><Button variant="secondary">Secondary</Button></span>
        <span class="button-demo__slot" {@attach lock}><Button variant="ghost">Ghost</Button></span>
        <span class="button-demo__slot" {@attach lock}><Button variant="destructive" icon={Trash}>Delete</Button></span>
      </div>
    </section>
    <section>
      <h4>Icons and sizes</h4>
      <div class="button-demo__row">
        <span class="button-demo__slot" {@attach lock}>
          <Button variant="secondary" size="sm" icon={Plus}>Add item</Button>
        </span>
        <span class="button-demo__slot" {@attach lock}><Button iconRight={Arrow}>Continue</Button></span>
        <span class="button-demo__slot" {@attach lock}>
          <Button variant="ghost" icon={Dots} aria-label="More options" />
        </span>
        <span class="button-demo__slot" {@attach lock}><Button variant="secondary" size="lg">Large</Button></span>
      </div>
    </section>
    <section>
      <h4>Feedback and states</h4>
      <div class="button-demo__row">
        <span class="button-demo__slot" {@attach lock}>
          <Button
            variant="secondary"
            icon={linkCopied.on ? Check : Copy}
            onclick={() => {
              navigator.clipboard?.writeText(location.href).catch(() => {});
              linkCopied.fire();
            }}
          >
            {linkCopied.on ? "Copied" : "Copy link"}
          </Button>
        </span>
        <span class="button-demo__slot" {@attach lock}>
          <Button
            variant="secondary"
            icon={copied.on ? Check : Copy}
            aria-label={copied.on ? "Copied" : "Copy"}
            onclick={copied.fire}
          />
        </span>
        <span class="button-demo__slot" {@attach lock}>
          <Button
            variant="secondary"
            icon={upload === "done" ? Check : Upload}
            loading={upload === "loading"}
            onclick={startUpload}
          >
            Upload file
          </Button>
        </span>
        <span class="button-demo__slot" {@attach lock}><Button variant="secondary" disabled>Disabled</Button></span>
      </div>
      <p class="button-demo__status" aria-live="polite">{status}</p>
    </section>
  </div>
</div>

<style>:global {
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
}</style>
