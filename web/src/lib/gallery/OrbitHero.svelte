<script lang="ts">
  import {
    mdiArrowExpand,
    mdiArrowRight,
    mdiChevronLeft,
    mdiChevronRight,
    mdiClose,
    mdiCloudCheckOutline,
    mdiImageMultipleOutline,
    mdiTuneVariant,
  } from '@mdi/js';

  let { bn, signedIn, canRegister }: { bn: boolean; signedIn: boolean; canRegister: boolean } = $props();
  const t = (en: string, bd: string) => (bn ? bd : en);
  const photos = $derived([
    ['lake', t('A cabin on a mountain lake', 'পাহাড়ি হ্রদের ধারে একটি ঘর')],
    ['dog', t('Golden retriever', 'গোল্ডেন রিট্রিভার')],
    ['sun', t('Sunrise over the hills', 'পাহাড়ের ওপরে সূর্যোদয়')],
    ['sea', t('Waves on a sandy beach', 'সৈকতের ঢেউ')],
  ]);
  const steps = $derived([
    [
      mdiImageMultipleOutline,
      t('Browse for free', 'বিনামূল্যে দেখুন'),
      t(
        'Sign in on Android and choose which photos and videos your gallery can show.',
        'অ্যান্ড্রয়েডে লগইন করে গ্যালারিতে কোন ছবি ও ভিডিও দেখাবেন বেছে নিন।',
      ),
    ],
    [
      mdiTuneVariant,
      t('Choose your albums', 'অ্যালবাম বেছে নিন'),
      t(
        'Browse by date or album, even offline. Your photos stay on your phone until you choose backup.',
        'অফলাইনেও তারিখ বা অ্যালবাম ধরে দেখুন। ব্যাকআপ চালু করার আগ পর্যন্ত ছবি ফোনেই থাকে।',
      ),
    ],
    [
      mdiCloudCheckOutline,
      t('Turn on backup', 'ব্যাকআপ চালু করুন'),
      t(
        'With a paid plan, select albums for automatic backup. You decide when uploads start.',
        'পেইড প্ল্যানে স্বয়ংক্রিয় ব্যাকআপের জন্য অ্যালবাম বাছুন। কখন আপলোড শুরু হবে তা আপনার সিদ্ধান্ত।',
      ),
    ],
  ]);
  let viewer: HTMLDialogElement;
  let active = $state(0);
  function move(n: number) {
    active = (active + n + photos.length) % photos.length;
  }
</script>

{#snippet icon(path: string, size = 22)}
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={path} /></svg>
{/snippet}
<section class="hero">
  <div class="intro">
    <h1>{t('Your photos,', 'আপনার ছবি,')} <span>{t('your way.', 'আপনার মতো।')}</span></h1>
    <p>
      {t(
        'Enjoy a free Android gallery for your photos and videos. Add cloud backup when you’re ready, for just the albums you choose.',
        'অ্যান্ড্রয়েডে বিনামূল্যে ছবি আর ভিডিও দেখুন। যখন ইচ্ছে, পছন্দের অ্যালবামগুলোর জন্য ক্লাউড ব্যাকআপ চালু করুন।',
      )}
    </p>
    <div class="actions">
      <a class="primary" href={signedIn ? '/photos' : canRegister ? '/register' : '/auth/login'}>
        {signedIn
          ? t('My photos', 'আমার ছবি')
          : canRegister
            ? t('Create an account', 'অ্যাকাউন্ট খুলুন')
            : t('Sign in', 'লগইন')}{@render icon(mdiArrowRight, 19)}
      </a>
      <a href="#plans">{t('View plans', 'প্ল্যান দেখুন')}</a>
    </div>
  </div>
  <div class="mosaic" role="group" aria-label={t('Sample gallery', 'নমুনা গ্যালারি')}>
    {#each photos as photo, i (photo[0])}
      <button
        type="button"
        class="tile"
        onclick={() => {
          active = i;
          viewer.showModal();
        }}
      >
        <img src={'/orbit-preview/' + photo[0] + '.webp'} alt={photo[1]} fetchpriority={i === 0 ? 'high' : 'auto'} />
        <span class="expand">{@render icon(mdiArrowExpand, 18)}</span>
      </button>
    {/each}
    <span class="badge">{@render icon(mdiImageMultipleOutline)}{t('My gallery', 'আমার গ্যালারি')}</span>
  </div>
</section>
<dialog
  bind:this={viewer}
  aria-label={t('Sample gallery', 'নমুনা গ্যালারি')}
  onkeydown={(e) => {
    if (e.key === 'ArrowRight') move(1);
    else if (e.key === 'ArrowLeft') move(-1);
  }}
>
  <img src={'/orbit-preview/' + photos[active][0] + '.webp'} alt={photos[active][1]} />
  <button type="button" class="close" aria-label={t('Close', 'বন্ধ করুন')} onclick={() => viewer.close()}>
    {@render icon(mdiClose)}
  </button>
  <button type="button" class="prev" aria-label={t('Previous', 'আগের ছবি')} onclick={() => move(-1)}>
    {@render icon(mdiChevronLeft)}
  </button>
  <button type="button" class="next" aria-label={t('Next', 'পরের ছবি')} onclick={() => move(1)}>
    {@render icon(mdiChevronRight)}
  </button>
</dialog>
<section id="features" aria-label={t('How it works', 'যেভাবে কাজ করে')}>
  {#each steps as step (step[0])}
    <div>
      <span>{@render icon(step[0], 26)}</span>
      <h2>{step[1]}</h2>
      <p>{step[2]}</p>
    </div>
  {/each}
</section>

<style>
  .hero {
    display: grid;
    grid-template-columns: 0.94fr 1fr;
    gap: 5%;
    align-items: center;
    padding: clamp(3rem, 6vw, 6rem) 0;
  }
  h1 {
    font-size: clamp(3rem, 6.1vw, 5.65rem);
    letter-spacing: -0.044em;
    line-height: 1.03;
    font-weight: 750;
  }
  h1 span {
    display: block;
    color: var(--accent);
  }
  :lang(bn) h1 {
    letter-spacing: 0;
    line-height: 1.28;
    font-size: clamp(2.5rem, 4.7vw, 4.4rem);
  }
  p {
    color: var(--muted);
    line-height: 1.6;
  }
  .intro p {
    font-size: clamp(1.05rem, 1.4vw, 1.24rem);
    max-width: 43ch;
    margin: 1.6rem 0 2rem;
  }
  .actions,
  a,
  .badge,
  #features span,
  dialog button,
  .expand {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.6rem;
  }
  .actions {
    justify-content: start;
    flex-wrap: wrap;
    gap: 0.8rem;
  }
  a {
    border-radius: 2rem;
    font-weight: 650;
    padding: 0.85rem 1.45rem;
    border: 1px solid var(--line);
  }
  .primary {
    color: white;
    background: #433ac7;
    border-color: transparent;
  }
  a:hover {
    background: var(--wash);
  }
  .primary:hover {
    background: #302590;
  }
  .mosaic {
    position: relative;
    display: grid;
    grid-template-columns: 1.17fr 1fr;
    grid-template-rows: repeat(12, 1fr);
    gap: clamp(7px, 1vw, 14px);
    aspect-ratio: 1.13;
  }
  button {
    cursor: pointer;
  }
  .tile {
    border-radius: clamp(16px, 2vw, 28px);
    overflow: hidden;
    position: relative;
  }
  .tile:nth-child(1) {
    grid-area: 1/1/9/2;
  }
  .tile:nth-child(2) {
    grid-area: 2/2/7/3;
  }
  .tile:nth-child(3) {
    grid-area: 9/1/13/2;
  }
  .tile:nth-child(4) {
    grid-area: 7/2/13/3;
  }
  .tile img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .tile:nth-child(2) img {
    object-position: center 38%;
  }
  .expand,
  dialog button {
    position: absolute;
    right: 12px;
    top: 12px;
    width: 40px;
    height: 40px;
    border-radius: 50%;
    background: #10112ebd;
    color: white;
  }
  .expand {
    opacity: 0;
    width: 32px;
    height: 32px;
  }
  .tile:hover .expand,
  .tile:focus-visible .expand {
    opacity: 1;
  }
  .badge {
    position: absolute;
    bottom: 9%;
    left: -5%;
    border-radius: 30px;
    background: white;
    color: #272343;
    font-size: 0.9rem;
    font-weight: 650;
    padding: 0.7rem 1rem;
    box-shadow: 0 5px 22px #14134120;
    pointer-events: none;
  }
  .badge :global(svg) {
    color: #433ac7;
  }
  dialog {
    margin: auto;
    border-radius: 18px;
    background: transparent;
    max-width: 94vw;
  }
  dialog::backdrop {
    background: #080821de;
  }
  dialog img {
    max-height: 85dvh;
    max-width: 94vw;
  }
  .next,
  .prev {
    top: calc(50% - 20px);
  }
  .prev {
    left: 12px;
  }
  #features {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 5%;
    border-block: 1px solid var(--line);
    padding: 3rem 0;
  }
  #features span {
    width: 48px;
    height: 48px;
    border-radius: 15px;
    background: var(--wash);
    color: var(--accent);
  }
  #features div:nth-child(2) span {
    background: #d8f5ec;
    color: #126659;
  }
  #features div:last-child span {
    background: #fff0dd;
    color: #974700;
  }
  h2 {
    font-size: 1.35rem;
    font-weight: 700;
    letter-spacing: -0.02em;
    margin: 0.85rem 0 0.35rem;
  }
  @media (max-width: 850px) {
    .hero {
      grid-template-columns: 1fr;
      gap: 2rem;
      padding: 2.4rem 0;
    }
    .intro {
      text-align: center;
    }
    .intro p {
      margin: 1.2rem auto 1.5rem;
    }
    .actions {
      justify-content: center;
      gap: 0.5rem;
    }
    a {
      font-size: 0.93rem;
      padding: 0.75rem 0.72rem;
    }
    .mosaic {
      width: min(96%, 540px);
      margin: auto;
    }
    #features {
      grid-template-columns: 1fr;
      gap: 1.6rem;
      padding: 2rem 0;
    }
    #features div {
      padding-left: 62px;
      position: relative;
    }
    #features span {
      position: absolute;
      left: 0;
    }
    h2 {
      margin-top: 0;
    }
  }
</style>
