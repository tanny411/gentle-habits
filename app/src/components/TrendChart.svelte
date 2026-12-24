<script>
  import { shortLabel } from '../lib/dates.js'
  import { tooltip } from '../lib/tooltip.svelte.js'

  // days: date strings. values: a number from 0 to 1, or null for a gap. describe(i) gives the hover text.
  let { days, values, describe } = $props()

  const H = 170
  const PAD = { left: 40, right: 44, top: 12, bottom: 26 }

  let width = $state(600)
  let hover = $state(null)

  const n = $derived(days.length)
  const step = $derived(n > 1 ? (width - PAD.left - PAD.right) / (n - 1) : 0)
  const x = (i) => PAD.left + i * step
  const y = (v) => PAD.top + (1 - v) * (H - PAD.top - PAD.bottom)

  // A new line segment starts after each gap.
  const path = $derived(
    values
      .map((v, i) => (v === null ? null : `${i === 0 || values[i - 1] === null ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`))
      .filter(Boolean)
      .join(' '),
  )

  const lastIndex = $derived(values.findLastIndex((v) => v !== null))
  const ticks = $derived(n > 2 ? [0, Math.floor((n - 1) / 2), n - 1] : [...Array(n).keys()])

  let svg
  function move(e) {
    const r = svg.getBoundingClientRect()
    const i = Math.round((e.clientX - r.left - PAD.left) / (step || 1))
    hover = Math.min(Math.max(i, 0), n - 1)
    const v = values[hover]
    tooltip.text = describe(hover)
    tooltip.x = r.left + x(hover)
    tooltip.y = r.top + (v === null ? PAD.top : y(v))
    tooltip.below = tooltip.y < 80
    tooltip.show = true
  }

  function leave() {
    hover = null
    tooltip.show = false
  }
</script>

<div class="wrap" bind:clientWidth={width}>
  <svg bind:this={svg} {width} height={H} role="img" aria-label="Trend line of the share of planned days done">
    {#each [0, 0.5, 1] as g (g)}
      <line class="grid" x1={PAD.left} x2={width - PAD.right} y1={y(g)} y2={y(g)} />
      <text class="axis" x={PAD.left - 8} y={y(g)} text-anchor="end" dominant-baseline="middle">{g * 100}%</text>
    {/each}
    {#each ticks as i (i)}
      <text class="axis" x={x(i)} y={H - 6} text-anchor={i === 0 ? 'start' : i === n - 1 ? 'end' : 'middle'}>{shortLabel(days[i])}</text>
    {/each}

    <path class="line" d={path} />

    {#if lastIndex >= 0}
      <circle class="dot" cx={x(lastIndex)} cy={y(values[lastIndex])} r="4" />
      <text class="end" x={x(lastIndex) + 8} y={y(values[lastIndex])} dominant-baseline="middle">{Math.round(values[lastIndex] * 100)}%</text>
    {/if}

    {#if hover !== null}
      <line class="cross" x1={x(hover)} x2={x(hover)} y1={PAD.top} y2={H - PAD.bottom} />
      {#if values[hover] !== null}
        <circle class="dot" cx={x(hover)} cy={y(values[hover])} r="4" />
      {/if}
    {/if}

    <rect
      class="hit"
      x={PAD.left - 6}
      y="0"
      width={Math.max(0, width - PAD.left - PAD.right + 12)}
      height={H}
      onpointermove={move}
      onpointerleave={leave}
      role="presentation"
    />
  </svg>
</div>

<style>
  .wrap {
    width: 100%;
  }

  svg {
    display: block;
    overflow: visible;
  }

  .grid {
    stroke: var(--line);
    stroke-width: 1;
  }

  .axis {
    fill: var(--muted);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }

  .line {
    fill: none;
    stroke: var(--accent);
    stroke-width: 2;
    stroke-linejoin: round;
    stroke-linecap: round;
  }

  .dot {
    fill: var(--accent);
    stroke: var(--surface);
    stroke-width: 2;
  }

  .end {
    fill: var(--text);
    font-size: 12px;
    font-weight: 600;
  }

  .cross {
    stroke: var(--muted);
    stroke-width: 1;
  }

  .hit {
    fill: transparent;
    cursor: crosshair;
  }
</style>
