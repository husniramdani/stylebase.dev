<script setup lang="ts">
import { ref } from "vue"

import { NumberTicker } from "../../../registry/stylebase-vue/ui/number-ticker"

// The preview: a revenue card whose total and change roll in on first view; − and + move both by a random step.

const money: Intl.NumberFormatOptions = {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
}
const percent: Intl.NumberFormatOptions = {
  style: "percent",
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
  signDisplay: "exceptZero",
}
const between = (min: number, max: number) =>
  Math.round(min + Math.random() * (max - min))

const revenue = ref(48240)
const change = ref(0.124)
function step(sign: number) {
  revenue.value = Math.max(0, revenue.value + sign * between(600, 6400))
  change.value =
    Math.round((change.value + (sign * between(8, 46)) / 1000) * 1000) / 1000
}
</script>

<template>
  <div class="number-ticker-demo">
    <div class="ntd-card">
      <div class="ntd-head">
        <span class="ntd-label">Revenue</span>
        <span class="ntd-period">This month</span>
      </div>
      <div class="ntd-value">
        <NumberTicker :value="revenue" :format="money" locale="en-US" />
      </div>
      <div class="ntd-meta">
        <span class="ntd-delta" :data-down="change < 0 || undefined">
          <svg viewBox="0 0 12 12" width="10" height="10" aria-hidden="true">
            <path
              d="M6 2.5v7M2.75 5.75 6 2.5l3.25 3.25"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
          <NumberTicker
            :value="change"
            :format="percent"
            locale="en-US"
            :duration="700"
            :delay="150"
          />
        </span>
        <span class="ntd-vs">vs last month</span>
      </div>
      <div class="ntd-actions">
        <button
          type="button"
          class="ntd-btn"
          aria-label="Decrease revenue"
          @click="step(-1)"
        >
          −
        </button>
        <button
          type="button"
          class="ntd-btn"
          aria-label="Increase revenue"
          @click="step(1)"
        >
          +
        </button>
      </div>
    </div>
  </div>
</template>

<style>
.number-ticker-demo { -webkit-font-smoothing: antialiased; place-items: center; width: 100%; font-family: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; display: grid; }
.ntd-card { color: #171717; background: #fff; border: 1px solid #e5e5e5; border-radius: 16px; width: min(100%, 300px); padding: 20px 20px 16px; box-shadow: 0 1px 2px #0000000f; }
.ntd-head { justify-content: space-between; align-items: baseline; gap: 12px; font-size: 13px; line-height: 18px; display: flex; }
.ntd-label { font-weight: 500; }
.ntd-period { color: #8f8f8f; }
.ntd-value { letter-spacing: -0.03em; margin-top: 10px; font-size: 38px; font-weight: 600; line-height: 1; }
.ntd-meta { align-items: center; gap: 8px; margin-top: 12px; font-size: 12.5px; display: flex; }
.ntd-delta { color: #15803d; background: #e9f9ef; border-radius: 999px; align-items: center; gap: 4px; height: 22px; padding: 0 8px 0 7px; font-weight: 500; display: inline-flex; }
.ntd-delta svg { transition: transform 0.3s cubic-bezier(0.22, 1, 0.36, 1); }
.ntd-delta[data-down] { color: #c02626; background: #fdecec; }
.ntd-delta[data-down] svg { transform: rotate(180deg); }
.ntd-vs { color: #8f8f8f; }
.ntd-actions { border-top: 1px solid #f0f0f0; gap: 6px; margin-top: 18px; padding-top: 14px; display: flex; }
.ntd-btn { color: #171717; height: 30px; font: inherit; cursor: pointer; background: #fff; border: 0; border-radius: 9px; flex: 1; margin: 0; padding: 0 12px; font-size: 15px; font-weight: 500; line-height: 1; transition: background-color 0.15s; box-shadow: 0 0 0 1px #e5e5e5; }
.ntd-btn:hover { background: #f7f7f7; }
.ntd-btn:focus-visible { outline-offset: 2px; outline: 2px solid #2f6bff; }
:where(.dark, [data-theme="dark"]) .ntd-card { color: #ededed; background: #232326; border-color: #ffffff14; }
:where(.dark, [data-theme="dark"]) .ntd-delta { color: #4ade80; background: #22c55e24; }
:where(.dark, [data-theme="dark"]) .ntd-delta[data-down] { color: #f87171; background: #ef444429; }
:where(.dark, [data-theme="dark"]) .ntd-actions { border-top-color: #ffffff12; }
:where(.dark, [data-theme="dark"]) .ntd-btn { color: #ededed; background: #2c2c30; box-shadow: 0 0 0 1px #ffffff1a; }
:where(.dark, [data-theme="dark"]) .ntd-btn:hover { background: #343439; }
.doc-card__preview .number-ticker-demo { position: absolute; inset: 0; }
.doc-card__preview .number-ticker-demo .ntd-card { zoom: 0.7; }
</style>
