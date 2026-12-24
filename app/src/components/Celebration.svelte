<script>
  import { bursts } from '../lib/celebrate.svelte.js'
</script>

<div class="overlay" aria-hidden="true">
  {#each bursts as b (b.id)}
    {#each b.particles as p, i (i)}
      <span
        class="emoji"
        style:left={`${p.x}%`}
        style:font-size={`${p.size}rem`}
        style:--dx={`${p.dx}vw`}
        style:--rise={`-${p.rise}vh`}
        style:--rot={`${p.rot}deg`}
        style:animation-duration={`${p.time}ms`}
        style:animation-delay={`${p.delay}ms`}
      >{p.emoji}</span>
    {/each}
  {/each}
</div>

<style>
  .overlay {
    position: fixed;
    inset: 0;
    pointer-events: none;
    overflow: hidden;
    z-index: 200;
  }

  .emoji {
    position: absolute;
    bottom: 8vh;
    opacity: 0;
    animation-name: float;
    animation-timing-function: cubic-bezier(0.2, 0.6, 0.3, 1);
    animation-fill-mode: forwards;
  }

  @keyframes float {
    0% {
      transform: translate(0, 0) rotate(0) scale(0.6);
      opacity: 0;
    }
    15% {
      opacity: 1;
    }
    70% {
      opacity: 1;
    }
    100% {
      transform: translate(var(--dx), var(--rise)) rotate(var(--rot)) scale(1);
      opacity: 0;
    }
  }
</style>
