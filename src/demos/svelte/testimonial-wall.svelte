<!--
  The preview: twelve quotes from product teams in columns that scroll opposite ways, under a small heading.
  Mirrors src/demos/testimonial-wall.tsx prop for prop, so both previews render the same.
-->
<script lang="ts">
  import { TestimonialWall, type Testimonial } from "../../../registry/stylebase-svelte/ui/testimonial-wall/index.js";

  const items: Testimonial[] = [
    {
      quote:
        "We pointed the --sui-* tokens at our brand colors and every component followed. Our product finally looks like one product.",
      name: "Lena Hartmann",
      role: "Design Lead",
      company: "Fieldnote",
      avatar: "/avatars/lena.jpg",
      rating: 5,
    },
    {
      quote:
        "We installed the agent skill and connected the shadcn MCP server. Our coding agent now reaches for the tokens instead of inventing hex codes.",
      name: "Jonas Weber",
      role: "Staff Engineer",
      company: "Ledgerline",
      avatar: "/avatars/jonas.jpg",
      verified: true,
    },
    {
      quote:
        "I opened the OTP Input expecting to fix the keyboard handling. There was nothing to fix. Paste, SMS autofill, one field for the screen reader instead of six – all there, and it still felt light.",
      name: "Priya Raman",
      role: "Frontend Engineer",
      company: "Tidepool Health",
      verified: true,
    },
    {
      quote:
        "Init the style, add a component by name, ship. Then actually read the file and learn something.",
      name: "Mara Lindqvist",
      role: "Product Designer",
      company: "Kitewise",
      avatar: "/avatars/mara.jpg",
      rating: 5,
    },
    {
      quote:
        "Our designers stopped redlining spacing in reviews. The defaults are calm and consistent, and dark mode follows one .dark class without a second pass.",
      name: "Daniel Okafor",
      role: "Head of Design",
      company: "Northpeak",
    },
    {
      quote:
        "Most components are one file with their CSS inside and need only Svelte 5. Our bundle audit took five minutes.",
      name: "Noah Fischer",
      role: "Tech Lead",
      company: "Parcelwise",
      avatar: "/avatars/noah.jpg",
      verified: true,
    },
    {
      quote:
        "The Thinking Loader's rays fade one after another instead of spinning. Built by people who care about the last 5%.",
      name: "Camille Roux",
      role: "Design Engineer",
      company: "Sundial",
      rating: 5,
    },
    {
      quote:
        "We shipped our assistant's chat in two days. Tool Call Card and Message Actions alone saved us a week of polish – the live timers, retry on errors and the little copy-to-check transitions were already better than what we had planned.",
      name: "Sofia Marino",
      role: "Product Manager",
      company: "Brightloop",
      avatar: "/avatars/sofia.jpg",
      verified: true,
    },
    {
      quote:
        "A Glow Cloud blinks at our visitors now. Finally a hero that doesn't look like every other AI-generated dashboard.",
      name: "Elif Demir",
      role: "Brand Designer",
      company: "Harbor Studio",
      rating: 5,
    },
    {
      quote:
        "The phone layouts are the real surprise. Integration Beam stacks its beams vertically and still fits a 320-pixel screen, which I can't say about our own app.",
      name: "Theo Brandt",
      role: "Mobile Engineer",
      company: "Copperleaf",
      avatar: "/avatars/theo.jpg",
    },
    {
      quote:
        "Reduced motion, focus rings and live regions are already in the file. I didn't have to argue for any of it in planning.",
      name: "Marcus Lee",
      role: "Accessibility Lead",
      company: "Quillstack",
      verified: true,
    },
    {
      quote:
        "I use it as a reference as much as a library. When a junior asks how a fold-away should feel, I just send them the Decision Inbox source.",
      name: "Hana Sato",
      role: "Principal Designer",
      company: "Plainview",
      rating: 5,
    },
  ];
</script>

<div class="testimonial-wall-demo testimonial-wall-demo--clean">
  <header class="testimonial-wall-demo__head"
    ><p class="testimonial-wall-demo__eyebrow">Testimonials</p><h2 class="testimonial-wall-demo__title">Loved by product teams</h2></header
  ><TestimonialWall {items} speed={26} label="What product teams say" />
</div>

<style>:global {
.testimonial-wall-demo { -webkit-font-smoothing: antialiased; justify-items: center; gap: 24px; width: 100%; min-width: 0; max-width: 1000px; margin-inline: auto; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; display: grid; }
.testimonial-wall-demo :is(.ui-tw, .ui-twc) { --ui-tw-height: 580px; --ui-twc-height: 580px; }
.testimonial-wall-demo__head { text-align: center; justify-items: center; gap: 6px; padding-inline: 16px; animation: 0.6s cubic-bezier(0.22, 1, 0.36, 1) 0.12s both testimonial-wall-demo-in; display: grid; }
.testimonial-wall-demo__eyebrow { color: #8f8f8f; margin: 0; font-size: 12.5px; font-weight: 500; line-height: 16px; }
.testimonial-wall-demo__title { letter-spacing: -0.025em; color: #171717; text-wrap: balance; margin: 0; font-size: 26px; font-weight: 600; line-height: 1.15; }
@keyframes testimonial-wall-demo-in { 0% { opacity: 0; filter: blur(2px); transform: translateY(4px); } }
@media (prefers-reduced-motion: reduce) { .testimonial-wall-demo__head { animation: none; } }
:where(.dark, [data-theme="dark"]) .testimonial-wall-demo__eyebrow { color: #8b8b92; }
:where(.dark, [data-theme="dark"]) .testimonial-wall-demo__title { color: #ededed; }
.doc-card__preview .testimonial-wall-demo { box-sizing: border-box; transform-origin: 0 0; flex-direction: column; width: 263.158%; max-width: none; height: 263.158%; padding: 95px 30px 0; display: flex; position: absolute; top: 0; left: 0; transform: scale(0.38); }
.doc-card__preview .testimonial-wall-demo__head { display: none; }
.doc-card__preview .testimonial-wall-demo :is(.ui-tw, .ui-twc) { --ui-tw-fade: 110px; --ui-twc-fade: 120px; flex: 1; height: auto; min-height: 0; }
.stage:has(.testimonial-wall-demo) { height: 760px; padding: 48px 32px 32px; }
/* Reduced motion shows every quote in a still wall, so the stage grows with it */
.stage:has(.testimonial-wall-demo [data-static]) { height: auto; }
@media (width <= 760px) {
  .stage:has(.testimonial-wall-demo) { height: 720px; min-height: 0; padding: 56px 12px 16px; }
  .testimonial-wall-demo { gap: 18px; }
  .testimonial-wall-demo :is(.ui-tw, .ui-twc) { --ui-tw-height: 540px; --ui-twc-height: 540px; }
  .testimonial-wall-demo__head { padding-inline: 48px; }
  .testimonial-wall-demo__title { font-size: 22px; }
}
.testimonial-wall-demo--clean .testimonial-wall-demo__eyebrow { letter-spacing: 0.5px; text-transform: uppercase; color: #00000073; font-size: 10px; font-weight: 500; line-height: 16px; }
.testimonial-wall-demo--clean .testimonial-wall-demo__title { letter-spacing: -0.24px; color: #000; font-size: 24px; font-weight: 500; line-height: 32px; }
:where(.dark, [data-theme="dark"]) .testimonial-wall-demo--clean .testimonial-wall-demo__eyebrow { color: #ffffff73; }
:where(.dark, [data-theme="dark"]) .testimonial-wall-demo--clean .testimonial-wall-demo__title { color: #fff; }
@media (width <= 760px) {
  .testimonial-wall-demo--clean .testimonial-wall-demo__title { font-size: 22px; line-height: 28px; }
}
}</style>
