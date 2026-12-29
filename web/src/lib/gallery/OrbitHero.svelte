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
    <div class="kicker">
      {@render icon(mdiImageMultipleOutline, 19)}{t(
        'Android gallery · Cloud backup',
        'অ্যান্ড্রয়েড গ্যালারি · ক্লাউড ব্যাকআপ',
      )}
    </div>
    <h1>
      {t('All your photos in one place.', 'সব ছবি এক জায়গায়।')}
      <span>{t('You choose what to back up.', 'ব্যাকআপ নিন আপনার পছন্দমতো।')}</span>
    </h1>
    <p>
      {t(
        'Browse photos and videos on your phone for free, even offline. Add a storage plan to back up the albums you choose.',
        'অফলাইনেও বিনামূল্যে ফোনের ছবি ও ভিডিও দেখুন। পছন্দের অ্যালবাম ব্যাকআপ নিতে স্টোরেজ প্ল্যান বেছে নিন।',
      )}
    </p>
    <div class="actions">
      <a class="primary" href={signedIn ? '/photos' : canRegister ? '/register' : '/auth/login'}>
        {signedIn
          ? t('My photos', 'আমার ছবি')
          : canRegister
            ? t('Create an account', 'অ্যাকাউন্ট খুলুন')
            : t('Sign in', 'লগইন')}{@render icon(mdiArrowRight, 18)}
      </a>
      <a href="#plans">{t('View plans', 'প্ল্যান দেখুন')}</a>
    </div>
  </div>
  <div class="camera" role="group" aria-label={t('Sample gallery', 'নমুনা গ্যালারি')}>
    <button class="lens" type="button" onclick={() => viewer.showModal()} aria-label={t('Enlarge photo', 'ছবি বড় করুন')}>
      <svg class="dial" aria-hidden="true" viewBox="0 0 400 400">
        {#each ['#ffbb36', '#f15946', '#9860fe', '#488cff', '#79c964'] as color, i (color)}
          <circle
            cx="200"
            cy="200"
            r="195"
            fill="none"
            stroke={color}
            stroke-width="2.5"
            stroke-linecap="round"
            pathLength="360"
            stroke-dasharray="55 305"
            transform={'rotate(' + (i * 72 - 152) + ' 200 200)'}
          />
        {/each}
        {#each Array(120) as _, i (i)}
          <path
            d={i % 10 === 0 ? 'M200 13v10' : i % 5 === 0 ? 'M200 15v6' : 'M200 16v3'}
            stroke={i % 10 === 0 ? '#b9c1ca' : '#626975'}
            transform={'rotate(' + i * 3 + ' 200 200)'}
          />
        {/each}
        <path d="M196 25h8l-4 6z" fill="white" transform={'rotate(' + active * 90 + ' 200 200)'} />
      </svg>
      <img src={'/orbit-preview/' + photos[active][0] + '.webp'} alt={photos[active][1]} fetchpriority="high" />
      <span class="expand">{@render icon(mdiArrowExpand, 19)}</span>
    </button>
    <div class="strip">
      <button type="button" aria-label={t('Previous preview', 'আগের নমুনা')} onclick={() => move(-1)}>
        {@render icon(mdiChevronLeft)}
      </button>
      {#each photos as photo, i (photo[0])}
        <button
          class="thumb"
          type="button"
          aria-pressed={active === i}
          onclick={() => {
            active = i;
            viewer.showModal();
          }}
        >
          <img src={'/orbit-preview/' + photo[0] + '.webp'} alt={photo[1]} />
        </button>
      {/each}
      <button type="button" aria-label={t('Next preview', 'পরের নমুনা')} onclick={() => move(1)}>
        {@render icon(mdiChevronRight)}
      </button>
    </div>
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
    grid-template-columns: 46% 49%;
    gap: 5%;
    align-items: center;
    min-height: min(860px, calc(100svh - 78px));
    padding: clamp(4rem, 6vw, 7rem) 0;
  }
  .kicker,
  .actions,
  a,
  button,
  .strip,
  .expand {
    display: flex;
    align-items: center;
    gap: 0.65rem;
  }
  .kicker {
    font-size: 0.92rem;
    font-weight: 550;
    color: var(--muted);
    margin-bottom: 1.6rem;
  }
  .kicker :global(svg) {
    color: var(--accent);
  }
  h1 {
    font-size: clamp(3rem, 5.15vw, 5rem);
    letter-spacing: -0.048em;
    line-height: 1.015;
    font-weight: 700;
    text-wrap: balance;
  }
  h1 span {
    display: block;
    color: var(--secondary);
  }
  :lang(bn) h1 {
    line-height: 1.24;
    letter-spacing: 0;
    font-size: clamp(2.55rem, 4.4vw, 4.4rem);
  }
  p {
    color: var(--muted);
    line-height: 1.7;
  }
  .intro p {
    font-size: clamp(1.05rem, 1.32vw, 1.23rem);
    max-width: 46ch;
    margin: 1.7rem 0 2rem;
  }
  a {
    padding: 0.72rem 1.25rem;
    border-radius: 8px;
    border: 1px solid var(--line);
    font-weight: 600;
    font-size: 0.97rem;
  }
  a:hover,
  .strip button:hover {
    background: var(--wash);
  }
  .primary {
    background: var(--accent);
    border-color: transparent;
    color: var(--on-accent);
  }
  .primary:hover {
    background: color-mix(in srgb, var(--accent) 88%, var(--ink));
  }
  .camera {
    display: grid;
    justify-items: center;
    gap: 1.6rem;
  }
  button,
  .expand {
    cursor: pointer;
    justify-content: center;
  }
  .lens {
    position: relative;
    width: min(100%, 56vh, 540px);
    aspect-ratio: 1;
    border-radius: 50%;
    background: #20242a;
    box-shadow:
      inset 0 0 0 3px #111419,
      0 16px 26px -18px #121a2b66;
  }
  .dial {
    position: absolute;
    inset: 0;
    width: 100%;
  }
  .lens img {
    position: absolute;
    inset: 9%;
    width: 82%;
    height: 82%;
    border-radius: 50%;
    box-shadow:
      0 0 0 5px #111419,
      0 0 0 6px #3e4348;
  }
  img {
    object-fit: cover;
  }
  .expand {
    position: absolute;
    bottom: 15%;
    background: #111822b0;
    color: white;
    width: 38px;
    height: 38px;
    border-radius: 50%;
    opacity: 0;
  }
  .lens:is(:hover, :focus-visible) .expand {
    opacity: 1;
  }
  .strip {
    gap: 6px;
  }
  .strip button {
    width: 44px;
    height: 44px;
    border-radius: 50%;
    color: var(--muted);
  }
  .strip .thumb {
    width: 56px;
    border-radius: 8px;
    padding: 3px;
  }
  .thumb img {
    width: 100%;
    height: 100%;
    border-radius: 5px;
  }
  .thumb[aria-pressed='true'] {
    outline: 2px solid var(--accent);
    outline-offset: -1px;
  }
  dialog button {
    position: absolute;
    right: 12px;
    top: 12px;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: #10151abf;
    color: white;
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
    display: flex;
    color: var(--accent);
  }
  #features h2 {
    font-weight: 650;
    letter-spacing: -0.025em;
    font-size: 1.45rem;
    margin: 1rem 0 0.45rem;
  }
  @media (max-width: 820px) {
    .hero {
      grid-template-columns: 1fr;
      gap: 2.5rem;
      min-height: auto;
      padding: 3rem 0;
    }
    .intro {
      max-width: 33rem;
      margin: auto;
      text-align: center;
    }
    h1 {
      font-size: clamp(2.45rem, 9vw, 3.65rem);
    }
    :lang(bn) h1 {
      font-size: clamp(2rem, 8vw, 3rem);
    }
    .kicker,
    .actions {
      justify-content: center;
    }
    .kicker {
      margin-bottom: 1rem;
      font-size: 0.83rem;
    }
    .intro p {
      margin: 1.2rem auto 1.4rem;
      font-size: 1rem;
    }
    a {
      font-size: 0.9rem;
      padding: 0.65rem 0.8rem;
    }
    .camera {
      gap: 1rem;
    }
    .lens {
      width: min(94%, 400px);
    }
    .strip {
      gap: 3px;
    }
    .strip .thumb {
      width: clamp(42px, 13vw, 56px);
    }
    #features {
      grid-template-columns: 1fr;
      gap: 1.6rem;
      padding: 2rem 0;
    }
    #features div {
      position: relative;
      padding-left: 42px;
    }
    #features span {
      position: absolute;
      left: 0;
      top: 6px;
    }
    #features h2 {
      margin-top: 0;
    }
  }
</style>
