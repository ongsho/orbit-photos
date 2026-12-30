<script lang="ts">
  import type { Snippet } from 'svelte';
  import { orbitLanguage } from './orbit/language.svelte.ts';
  import './orbit/orbit.css';
  import { framePhotos } from './orbit/samples.ts';
  import { settle } from './orbit/settle.ts';

  let { title, wide = false, children }: { title?: string; wide?: boolean; children?: Snippet } = $props();
  const bn = $derived(orbitLanguage.bn);
</script>

<div class="orbit-ui frame" lang={bn ? 'bn' : 'en'}>
  <div class="side">
    <header>
      <a href="/"><img src="/orbit.svg?v=cb01eba" alt="" width="34" height="34" />Orbit Photos</a>
      <button type="button" onclick={() => orbitLanguage.toggle()}>{bn ? 'English' : 'বাংলা'}</button>
    </header>
    <main class:wide>
      {#if title}<h1>{title}</h1>{/if}
      {@render children?.()}
    </main>
  </div>
  <div class="photos" aria-hidden="true" {@attach settle}>
    {#each framePhotos as photo (photo.id)}
      <span class="tile" data-tile><img src={photo.src} alt="" style:object-position={photo.focus} /></span>
    {/each}
  </div>
</div>

<style>
  .frame {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.15fr);
    min-height: 100dvh;
    min-width: 100%;
  }
  .side {
    display: flex;
    flex-direction: column;
    padding: 0 var(--edge);
  }
  header,
  header a {
    display: flex;
    align-items: center;
  }
  header {
    justify-content: space-between;
    min-height: 72px;
  }
  header a {
    gap: 0.65rem;
    font-size: 1.32rem;
    font-weight: 680;
    letter-spacing: -0.015em;
  }
  header button {
    min-height: 44px;
    color: var(--muted);
    font-weight: 540;
    cursor: pointer;
  }
  header button:hover {
    color: var(--ink);
  }
  main {
    width: 100%;
    max-width: 25rem;
    margin: auto;
    padding: 2rem 0 5rem;
  }
  main.wide {
    max-width: 36rem;
  }
  h1 {
    margin-bottom: 1.8rem;
    font-size: clamp(2.2rem, 3.6vw, 3.1rem);
    font-stretch: 88%;
  }
  .photos {
    position: sticky;
    top: 0;
    display: grid;
    grid-template: repeat(6, minmax(0, 1fr)) / repeat(3, minmax(0, 1fr));
    gap: 5px;
    height: 100dvh;
    overflow: clip;
  }
  .tile {
    display: block;
    grid-row: span 2;
    overflow: hidden;
    background: var(--wash);
  }
  .tile:nth-child(1) {
    grid-area: 1 / 1 / 4 / 3;
  }
  .tile:nth-child(2) {
    grid-area: 1 / 3 / 3 / 4;
  }
  .tile:nth-child(3) {
    grid-area: 3 / 3 / 5 / 4;
  }
  .tile:nth-child(4) {
    grid-area: 4 / 1 / 7 / 2;
  }
  .tile:nth-child(5) {
    grid-area: 4 / 2 / 7 / 3;
  }
  .tile:nth-child(6) {
    grid-area: 5 / 3 / 7 / 4;
  }
  .tile img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  @media (max-width: 900px) {
    .frame {
      grid-template-columns: minmax(0, 1fr);
      grid-template-rows: 1fr auto;
    }
    main {
      margin: 0 auto;
      padding: 1.5rem 0 2.5rem;
    }
    .photos {
      position: static;
      grid-template: 24vw / repeat(4, minmax(0, 1fr));
      gap: 3px;
      height: auto;
    }
    .tile:nth-child(n) {
      grid-area: auto;
    }
    .tile:nth-child(n + 5) {
      display: none;
    }
  }
</style>
