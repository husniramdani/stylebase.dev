<!--
  Frost Cloud – a little cloud with eyes on a colored sky, as a self-contained Svelte 5 component.
  Frosted white and a little see-through, the sky shining through softly towards the bottom, eyes cut out of it.
  It floats and breathes, turns a little to look left and right, blinks now and then,
  follows the pointer with its eyes and gives a squishy bounce and a wink when clicked.
  Everything moves on soft springs; it runs only while on screen and keeps still with prefers-reduced-motion.
  The styles live in the <style> block below, so no extra files are needed.
-->
<script lang="ts" module>
  export type FrostCloudProps = {
    /** Fill the whole illustration with the sky gradient; false leaves the cloud on a transparent background */
    background?: boolean;
    /** "blue": a blue-to-cyan sky · "orange": a red-to-orange sky */
    color?: "blue" | "orange";
    /** The eyes follow the pointer while it's over the illustration */
    followPointer?: boolean;
    class?: string;
    /** Accessible description of the illustration */
    label?: string;
  };

  /* The cloud: puffs that melt into one shape through a soft "goo" filter */
  const PUFFS = [
    { cx: 115, cy: 93, r: 43 }, // the big puff on top
    { cx: 163, cy: 111, r: 39 }, // right
    { cx: 156, cy: 155, r: 31 }, // bottom right
    { cx: 107, cy: 155, r: 35 }, // bottom
    { cx: 72, cy: 126, r: 34 }, // left
  ];
  /** Fills the middle between the puffs */
  const CORE = { x: 80, y: 100, width: 80, height: 65 };
  /** Two wide pills, close together, a little below the middle */
  const EYES = { y: 106, w: 18, h: 31, left: 96.5, right: 127.5 };
  const CX = 120;
  const CY = 120;
  const BOTTOM = 180;

  /** Idle glances: straight, left, right, up and to the side, down and to the side */
  const GLANCES = [
    { x: 0, y: 0 },
    { x: -1, y: 0.05 },
    { x: 1, y: -0.05 },
    { x: 0, y: 0 },
    { x: 0.65, y: -0.55 },
    { x: -0.7, y: 0.35 },
  ];

  const about = (x: number, y: number, t: string) => `translate(${x} ${y}) ${t} translate(${-x} ${-y})`;
</script>

<script lang="ts">
  let {
    background = true,
    color = "blue",
    followPointer = true,
    class: className,
    label = "A frosted white cloud with eyes that floats, looks around and blinks",
  }: FrostCloudProps = $props();

  const uid = $props.id();
  const safe = uid.replace(/[^a-zA-Z0-9_-]/g, "");
  const id = (name: string) => `fc${safe}-${name}`;

  let root: HTMLDivElement | null = $state(null);
  let floatRef: SVGGElement | null = $state(null);
  let turnRef: SVGGElement | null = $state(null);
  let eyesRef: SVGGElement | null = $state(null);
  let leftEye: SVGGElement | null = $state(null);
  let rightEye: SVGGElement | null = $state(null);
  let shineRef: SVGEllipseElement | null = $state(null);
  let shadowRef: SVGEllipseElement | null = $state(null);

  $effect(() => {
    const el = root;
    const follow = followPointer;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const look = { x: 0, y: 0, vx: 0, vy: 0 };
    const target = { x: 0, y: 0 };
    const squish = { p: 0, v: 0 }; // click bounce
    let pointer = false;
    let nextGlance = 1.2;
    let nextBlink = 1.8;
    let blinkAt = -1;
    let blinkTwice = false;
    let winkAt = -1;
    let frame = 0;
    let last = 0;
    let time = 0;

    const blinkScale = (since: number, length = 0.16) =>
      since < 0 || since > length ? 1 : 1 - 0.9 * Math.sin((since / length) * Math.PI);

    const draw = () => {
      const float = still ? 0 : Math.sin(time * 1.1) * 5;
      const breathe = still ? 0 : Math.sin(time * 1.1 + Math.PI / 2) * 0.012;
      const sy = 1 + breathe - squish.p * 0.12;
      const sx = 1 - breathe + squish.p * 0.1;
      floatRef?.setAttribute(
        "transform",
        `translate(0 ${float.toFixed(2)}) ${about(CX, BOTTOM, `scale(${sx.toFixed(4)} ${sy.toFixed(4)})`)}`,
      );
      // Turning: the body shifts and tilts a little, the eyes move further, the shine slides the other way
      turnRef?.setAttribute(
        "transform",
        `translate(${(look.x * 4).toFixed(2)} ${(look.y * 2).toFixed(2)}) ${about(CX, CY, `rotate(${(look.x * 2.5).toFixed(2)}) scale(${(1 - Math.abs(look.x) * 0.025).toFixed(4)} 1)`)}`,
      );
      eyesRef?.setAttribute("transform", `translate(${(look.x * 12).toFixed(2)} ${(look.y * 7).toFixed(2)})`);
      shineRef?.setAttribute("transform", `translate(${(-look.x * 7).toFixed(2)} ${(-look.y * 3).toFixed(2)})`);
      const both =
        blinkAt < 0
          ? 1
          : Math.min(blinkScale(time - blinkAt), blinkTwice ? blinkScale(time - blinkAt - 0.26) : 1);
      const wink = blinkScale(time - winkAt, 0.34);
      const eyeY = EYES.y + EYES.h / 2;
      leftEye?.setAttribute("transform", about(EYES.left + EYES.w / 2, eyeY, `scale(1 ${both.toFixed(3)})`));
      rightEye?.setAttribute(
        "transform",
        about(EYES.right + EYES.w / 2, eyeY, `scale(1 ${Math.min(both, wink).toFixed(3)})`),
      );
      // The shadow shrinks and fades as the cloud rises
      const lift = (float + 5) / 10;
      shadowRef?.setAttribute("transform", about(CX, 210, `scale(${(1 - lift * 0.12).toFixed(3)} 1)`));
      shadowRef?.setAttribute("opacity", (0.34 - lift * 0.1).toFixed(3));
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - (last || now)) / 1000);
      last = now;
      time += dt;

      if (!pointer && time > nextGlance) {
        const g = GLANCES[Math.floor(Math.random() * GLANCES.length)];
        target.x = g.x;
        target.y = g.y;
        nextGlance = time + 1.4 + Math.random() * 2.2;
      }
      if (time > nextBlink) {
        blinkAt = time;
        blinkTwice = Math.random() < 0.25;
        nextBlink = time + 2.4 + Math.random() * 3;
      }

      // Springs: the gaze settles softly, the bounce wobbles out
      look.vx += ((target.x - look.x) * 70 - look.vx * 13) * dt;
      look.vy += ((target.y - look.y) * 70 - look.vy * 13) * dt;
      look.x += look.vx * dt;
      look.y += look.vy * dt;
      squish.v += (-squish.p * 220 - squish.v * 9) * dt;
      squish.p += squish.v * dt;

      draw();
      frame = requestAnimationFrame(tick);
    };

    const start = () => {
      if (frame || still) return;
      last = 0;
      frame = requestAnimationFrame(tick);
    };
    const stop = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()));
    io.observe(el);

    const onMove = (e: PointerEvent) => {
      if (!follow) return;
      const r = el.getBoundingClientRect();
      pointer = true;
      target.x = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width - 0.5) * 2.4));
      target.y = Math.max(-1, Math.min(1, ((e.clientY - r.top) / r.height - 0.5) * 2.4));
    };
    const onLeave = () => {
      pointer = false;
      target.x = 0;
      target.y = 0;
      nextGlance = time + 1.2;
    };
    const onDown = () => {
      squish.p = 0.9;
      squish.v = 0;
      winkAt = time + 0.12;
      if (still) {
        start();
        window.setTimeout(stop, 1200);
      }
    };
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", onLeave);
    el.addEventListener("pointerdown", onDown);
    draw();

    return () => {
      stop();
      io.disconnect();
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", onLeave);
      el.removeEventListener("pointerdown", onDown);
    };
  });
</script>

{#snippet puffs()}{#each PUFFS as p, i (i)}<circle cx={p.cx} cy={p.cy} r={p.r} />{/each}<rect {...CORE} />{/snippet}

<!-- A gradient stop whose color comes from a CSS variable, so the palette can change -->
{#snippet stop(offset: number, name: string, opacity?: number)}<stop
    {offset}
    style:stop-color={`var(--ui-fc-${name})`}
    style:stop-opacity={opacity}
  />{/snippet}

{#snippet eye(x: number, side: string)}{@const pill = {
    x,
    y: EYES.y,
    width: EYES.w,
    height: EYES.h,
    rx: EYES.w / 2,
  }}<!-- A soft shade around the hole, then the sky color inside with a slightly darker inner edge at the top --><rect
    {...pill}
    x={x - 1.5}
    y={EYES.y - 1}
    width={EYES.w + 3}
    height={EYES.h + 3}
    rx={EYES.w / 2 + 1.5}
    class="ui-fc__eye-drop"
    filter={`url(#${id("edge")})`}
  /><rect {...pill} fill={`url(#${id("hole")})`} /><clipPath id={id(`clip-${side}`)}><rect {...pill} /></clipPath
  ><rect
    {...pill}
    y={EYES.y + 2.5}
    class="ui-fc__eye-shade"
    fill="none"
    stroke-width="5"
    filter={`url(#${id("edge")})`}
    clip-path={`url(#${id(`clip-${side}`)})`}
  />{/snippet}

<div
  bind:this={root}
  class={["ui-fc", className].filter(Boolean).join(" ")}
  data-bg={background || undefined}
  data-color={color}
  role="img"
  aria-label={label}
  ><svg viewBox="0 0 240 240" aria-hidden="true"
    ><defs
      ><!-- Blur, then sharpen the edge again: the puffs melt into one soft cloud --><filter
        id={id("goo")}
        x="0"
        y="0"
        width="240"
        height="240"
        filterUnits="userSpaceOnUse"
        ><feGaussianBlur stdDeviation="3.5" /><feColorMatrix
          values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 28 -12"
        /></filter
      ><filter id={id("soft")} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse"
        ><feGaussianBlur stdDeviation="12" /></filter
      ><filter id={id("halo")} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse"
        ><feGaussianBlur stdDeviation="9" /></filter
      ><filter id={id("edge")} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse"
        ><feGaussianBlur stdDeviation="1.6" /></filter
      ><filter id={id("shade")} x="0" y="0" width="240" height="240" filterUnits="userSpaceOnUse"
        ><feGaussianBlur stdDeviation="5" /></filter
      ><g id={id("shape")} filter={`url(#${id("goo")})`}>{@render puffs()}</g><mask
        id={id("mask")}
        maskUnits="userSpaceOnUse"
        x="0"
        y="0"
        width="240"
        height="240"><use href={`#${id("shape")}`} fill="#fff" /></mask
      ><linearGradient id={id("frost")} x1="0" y1="50" x2="0" y2="192" gradientUnits="userSpaceOnUse"
        >{@render stop(0, "white")}{@render stop(1, "frost", 0.97)}</linearGradient
      ><linearGradient id={id("hole")} x1="0" y1="0" x2="0" y2="1"
        >{@render stop(0, "hole-1")}{@render stop(1, "hole-2")}</linearGradient
      ></defs
    ><ellipse
      bind:this={shadowRef}
      class="ui-fc__shadow"
      cx={CX}
      cy="210"
      rx="54"
      ry="7"
      filter={`url(#${id("shade")})`}
    /><g bind:this={floatRef}
      ><g bind:this={turnRef}
        ><!-- A soft halo around the cloud, and a fine edge right around it that keeps it crisp on white --><use
          href={`#${id("shape")}`}
          class="ui-fc__halo"
          filter={`url(#${id("halo")})`}
        /><use href={`#${id("shape")}`} class="ui-fc__edge" filter={`url(#${id("edge")})`} /><g
          mask={`url(#${id("mask")})`}
          ><rect width="240" height="240" fill={`url(#${id("frost")})`} /><!-- The sky shines through softly towards the bottom left; the edge stays bright white all around --><g
            filter={`url(#${id("soft")})`}
            class="ui-fc__tint"
            transform={`translate(-6 18) ${about(CX, CY, "scale(0.84 0.78)")}`}>{@render puffs()}</g
          ><ellipse
            bind:this={shineRef}
            cx="108"
            cy="78"
            rx="34"
            ry="14"
            fill="#fff"
            opacity="0.75"
            filter={`url(#${id("shade")})`}
          /></g
        ><g bind:this={eyesRef}
          ><g bind:this={leftEye}>{@render eye(EYES.left, "l")}</g><g bind:this={rightEye}
            >{@render eye(EYES.right, "r")}</g
          ></g
        ></g
      ></g
    ></svg
  ></div
>

<style>:global {
/* Palette as variables – blue, or red-orange via data-color="orange" */
.ui-fc {
  --ui-fc-sky-top: #2475ea;
  --ui-fc-sky-bottom: #4ac8f5;
  --ui-fc-sky-light: rgba(110, 225, 255, 0.55);
  --ui-fc-white: #ffffff;
  --ui-fc-frost: #eef8ff;
  --ui-fc-tint: rgba(70, 165, 235, 0.2);
  --ui-fc-hole-1: #3aaef2;
  --ui-fc-hole-2: #62cdfa;
  --ui-fc-eye-drop: rgba(40, 130, 210, 0.1);
  --ui-fc-eye-shade: rgba(10, 90, 190, 0.24);
  --ui-fc-halo: rgba(30, 150, 255, 0.2);
  --ui-fc-edge: rgba(20, 120, 240, 0.4);
  --ui-fc-shadow: rgba(10, 90, 200, 0.55);
  --ui-fc-ground: rgba(10, 80, 190, 0.4);
  position: relative;
  display: grid;
  place-items: center;
  width: 100%;
  aspect-ratio: 1;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  touch-action: manipulation;
}
.ui-fc[data-color="orange"] {
  --ui-fc-sky-top: #e94135;
  --ui-fc-sky-bottom: #fa9842;
  --ui-fc-sky-light: rgba(255, 205, 150, 0.5);
  --ui-fc-frost: #fff5f0;
  --ui-fc-tint: rgba(235, 110, 70, 0.2);
  --ui-fc-hole-1: #f05f42;
  --ui-fc-hole-2: #fba05b;
  --ui-fc-eye-drop: rgba(200, 70, 40, 0.1);
  --ui-fc-eye-shade: rgba(170, 40, 20, 0.24);
  --ui-fc-halo: rgba(240, 100, 60, 0.2);
  --ui-fc-edge: rgba(220, 80, 40, 0.4);
  --ui-fc-shadow: rgba(170, 50, 20, 0.5);
  --ui-fc-ground: rgba(150, 30, 10, 0.36);
}
.ui-fc svg { display: block; width: 100%; max-width: 320px; overflow: visible; }
.ui-fc__halo { fill: var(--ui-fc-halo); }
.ui-fc__edge { fill: var(--ui-fc-edge); }
.ui-fc__shadow { fill: var(--ui-fc-shadow); }
.ui-fc__tint { fill: var(--ui-fc-tint); }
.ui-fc__eye-drop { fill: var(--ui-fc-eye-drop); }
.ui-fc__eye-shade { stroke: var(--ui-fc-eye-shade); }

/* The sky: darker at the top, lighter at the bottom, a brighter patch behind the cloud – fills the whole box */
.ui-fc[data-bg] {
  --ui-fc-halo: rgba(255, 255, 255, 0.75);
  --ui-fc-edge: rgba(255, 255, 255, 0.5);
  --ui-fc-shadow: var(--ui-fc-ground);
  background:
    radial-gradient(60% 55% at 62% 42%, var(--ui-fc-sky-light), transparent 70%),
    linear-gradient(180deg, var(--ui-fc-sky-top), var(--ui-fc-sky-bottom));
}

/* Dark mode: follows a .dark class or data-theme="dark" on any ancestor, e.g. <html> – a deeper sky */
:where(.dark, [data-theme="dark"]) .ui-fc {
  --ui-fc-sky-top: #1659c8;
  --ui-fc-sky-bottom: #2aa6e6;
  --ui-fc-sky-light: rgba(90, 205, 255, 0.45);
  --ui-fc-ground: rgba(5, 50, 140, 0.5);
}
:where(.dark, [data-theme="dark"]) .ui-fc[data-color="orange"] {
  --ui-fc-sky-top: #bf2722;
  --ui-fc-sky-bottom: #ed701d;
  --ui-fc-sky-light: rgba(255, 175, 120, 0.42);
  --ui-fc-ground: rgba(110, 15, 5, 0.5);
}
:where(.dark, [data-theme="dark"]) .ui-fc:not([data-bg]) {
  --ui-fc-halo: rgba(255, 255, 255, 0.35);
  --ui-fc-edge: rgba(255, 255, 255, 0.25);
}
}</style>
