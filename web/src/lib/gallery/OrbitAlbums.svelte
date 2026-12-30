<script lang="ts">
  import { countMotion } from '#lib/gallery/motion/list.ts';
  import { Tween } from 'svelte/motion';
  import { SvelteSet } from 'svelte/reactivity';
  import { gigabytes, priceLabel, smallestFit, type Plan } from './orbit-plan.ts';
  import { sampleAlbums } from './orbit/samples.ts';

  let { bn, plans, need = $bindable(0) }: { bn: boolean; plans: Plan[]; need?: number } = $props();
  const t = (en: string, bd: string) => (bn ? bd : en);
  const number = (n: number) => new Intl.NumberFormat(bn ? 'bn-BD' : 'en').format(n);

  const on = new SvelteSet<string>(['camera', 'whatsapp']);
  const total = $derived(sampleAlbums.reduce((sum, album) => sum + (on.has(album.id) ? album.bytes : 0), 0));
  const paid = $derived(
    plans.filter((plan) => plan.upload && plan.months === 1).sort((a, b) => a.capacity - b.capacity),
  );
  const everything = sampleAlbums.reduce((sum, album) => sum + album.bytes, 0);
  const scale = $derived(Math.max(everything, ...paid.map((plan) => plan.capacity)));
  const fit = $derived(total > 0 ? smallestFit(plans, total) : undefined);
  const shown = new Tween(0, countMotion());
  $effect(() => {
    need = total;
    void shown.set(total);
  });
</script>

<section id="albums">
  <div class="words">
    <h2>{t('Pick the albums. See the storage they need.', 'অ্যালবাম বাছুন। কতটা জায়গা লাগবে দেখুন।')}</h2>
    <p>
      {t(
        'Your camera roll may matter more than your screenshots. In the app you switch on backup album by album, and nothing uploads until you do. Try it with this sample phone.',
        'স্ক্রিনশটের চেয়ে ক্যামেরার ছবি হয়তো বেশি জরুরি। অ্যাপে অ্যালবাম ধরে ধরে ব্যাকআপ চালু করবেন, তার আগে কিছুই আপলোড হয় না। নমুনা ফোনটি দিয়ে দেখুন।',
      )}
    </p>
  </div>

  <ul>
    {#each sampleAlbums as album (album.id)}
      <li>
        <label class:on={on.has(album.id)}>
          <img src={album.cover} alt="" loading="lazy" />
          <span class="name">
            {t(album.en, album.bn)}
            <small>{number(album.items)} {t('items', 'টি ফাইল')}, {gigabytes(album.bytes, bn)}</small>
          </span>
          <input
            type="checkbox"
            role="switch"
            checked={on.has(album.id)}
            onchange={() => on.delete(album.id) || on.add(album.id)}
          />
        </label>
      </li>
    {/each}
  </ul>

  <div class="gauge">
    <div class="track" aria-hidden="true">
      {#each sampleAlbums as album (album.id)}
        <span
          style:width={(on.has(album.id) ? (100 * album.bytes) / scale : 0) + '%'}
          style:background-image={`url(${album.cover})`}
        ></span>
      {/each}
    </div>
    <div class="marks" aria-hidden="true">
      {#each paid as plan (plan.code)}
        <span class:fit={fit?.code === plan.code} style:left={(100 * plan.capacity) / scale + '%'}>
          <b>{plan.name}</b>
          {gigabytes(plan.capacity, bn)}
        </span>
      {/each}
    </div>
    <div class="result" aria-live="polite">
      <strong>{gigabytes(shown.current, bn, 1)}</strong>
      <p>
        {#if total === 0}
          {t('Nothing to back up. The gallery stays free.', 'ব্যাকআপের কিছু নেই। গ্যালারি ফ্রিই থাকছে।')}
        {:else if fit}
          {t(
            `Fits ${fit.name}, ${priceLabel(fit)} a month.`,
            `${fit.name} প্ল্যানে ধরে যাবে, মাসে ${priceLabel(fit, true)}।`,
          )}
          <a class="link" href="#plans">{t('Compare plans', 'প্ল্যান মিলিয়ে দেখুন')}</a>
        {/if}
      </p>
    </div>
  </div>
</section>

<style>
  section {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
    gap: 3rem clamp(2rem, 8vw, 8rem);
    padding: clamp(4rem, 9vw, 8rem) var(--edge) clamp(3rem, 6vw, 5rem);
  }
  .words p {
    max-width: 34rem;
    margin-top: 1.3rem;
    color: var(--muted);
    font-size: 1.12rem;
  }
  li + li {
    border-top: 1px solid var(--line);
  }
  label {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.7rem 0;
    cursor: pointer;
  }
  label img {
    width: 58px;
    height: 58px;
    border-radius: 8px;
    object-fit: cover;
    filter: grayscale(1);
    opacity: 0.55;
    transition:
      filter var(--motion-slow),
      opacity var(--motion-slow);
  }
  .on img {
    filter: none;
    opacity: 1;
  }
  .name {
    flex: 1;
    font-size: 1.18rem;
    font-weight: 600;
    line-height: 1.35;
  }
  small {
    display: block;
    color: var(--muted);
    font-size: 0.95rem;
    font-weight: 450;
  }
  input {
    appearance: none;
    position: relative;
    flex: none;
    width: 54px;
    height: 32px;
    border-radius: 16px;
    background: color-mix(in srgb, var(--muted) 45%, var(--paper));
    cursor: pointer;
    transition: background-color var(--motion-base);
  }
  input::after {
    content: '';
    position: absolute;
    top: 4px;
    left: 4px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: var(--paper);
    transition: translate var(--spring-snappy-duration) var(--spring-snappy);
  }
  input:checked {
    background: var(--accent);
  }
  input:checked::after {
    translate: 22px 0;
  }

  .gauge {
    grid-column: 1 / -1;
  }
  .track {
    display: flex;
    height: clamp(64px, 8vw, 112px);
    background: var(--wash);
    border-radius: 6px;
    overflow: hidden;
  }
  .track span {
    flex: none;
    background-size: auto 100%;
    background-position: left center;
    transition: width var(--spring-gentle-duration) var(--ease-settle);
  }
  .marks {
    position: relative;
    height: 3.6rem;
  }
  .marks span {
    position: absolute;
    top: 0;
    padding: 0.55rem 0.55rem 0 0;
    border-right: 2px solid var(--line);
    color: var(--muted);
    font-size: 0.95rem;
    line-height: 1.3;
    text-align: right;
    white-space: nowrap;
    translate: -100% 0;
    transition:
      color var(--motion-base),
      border-color var(--motion-base);
  }
  .marks b {
    display: block;
    font-weight: 600;
  }
  .marks .fit {
    border-color: var(--mango);
    color: var(--ink);
  }
  .result {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.2rem 1.4rem;
    margin-top: 1rem;
  }
  .result strong {
    font-size: clamp(2.6rem, 6vw, 4.6rem);
    font-stretch: 84%;
    font-weight: 660;
    letter-spacing: -0.02em;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }
  .result p {
    font-size: 1.2rem;
  }
  .result .link {
    margin-left: 0.4rem;
    white-space: nowrap;
  }

  @media (max-width: 900px) {
    section {
      grid-template-columns: minmax(0, 1fr);
      gap: 1.8rem;
    }
    .marks span {
      font-size: 0.8rem;
      padding-right: 0.35rem;
    }
  }
</style>
