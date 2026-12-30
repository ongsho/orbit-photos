<script lang="ts">
  import type { Snippet } from 'svelte';
  import OrbitShell from './OrbitShell.svelte';
  import { framePhotos } from './orbit/samples.ts';
  import { settle } from './orbit/settle.ts';

  let { title, wide = false, children }: { title?: string; wide?: boolean; children?: Snippet } = $props();
</script>

<OrbitShell auth>
  <div class="frame">
    <div class="side" class:wide>
      {#if title}<h1>{title}</h1>{/if}
      {@render children?.()}
    </div>
    <div class="photos" aria-hidden="true" {@attach settle}>
      {#each framePhotos as photo (photo.id)}
        <span class="tile" data-tile><img src={photo.src} alt="" style:object-position={photo.focus} /></span>
      {/each}
    </div>
  </div>
</OrbitShell>

<style>
  .frame {
    display: grid;
    grid-template-columns: minmax(22rem, 1fr) minmax(0, 1fr);
    min-height: calc(100dvh - var(--navbar-height) - 8px);
    padding: 8px;
    gap: 8px;
  }
  .side {
    align-self: center;
    margin-inline: auto;
    width: 100%;
    max-width: 28rem;
    padding: 2rem clamp(1rem, 3cqi, 2rem);
  }
  .wide {
    max-width: 36rem;
  }
  h1 {
    margin-bottom: 1.5rem;
    font-size: var(--title);
  }
  .photos {
    position: sticky;
    top: calc(var(--navbar-height) + 8px);
    display: grid;
    grid-template: repeat(6, minmax(0, 1fr)) / repeat(3, minmax(0, 1fr));
    gap: 5px;
    height: calc(100dvh - var(--navbar-height) - 24px);
    overflow: clip;
  }
  .tile {
    display: block;
    border-radius: 10px;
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
  @container orbit (max-width: 760px) {
    .frame {
      display: block;
    }
    .photos {
      display: none;
    }
  }
</style>
