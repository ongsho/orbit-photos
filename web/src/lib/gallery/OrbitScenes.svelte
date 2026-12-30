<script lang="ts">
  import { prefersReducedMotion } from '#lib/gallery/motion/tokens.ts';
  import { mdiLinkVariant } from '@mdi/js';
  import { mapDots, mapSize } from './orbit/bangladesh.ts';
  import { memoryPhotos } from './orbit/samples.ts';
  import { watch } from './orbit/watch.ts';

  let { bn }: { bn: boolean } = $props();
  const t = (en: string, bd: string) => (bn ? bd : en);
  const small = (id: string) => `/orbit-preview/s/${id}.webp`;

  // Positions are in the 100 x 141 box of the dotted map.
  const stops = $derived([
    { id: 'river-boats', x: 82.9, y: 38.7, side: -1, name: t('Ratargul', 'রাতারগুল') },
    { id: 'tea', x: 78.8, y: 54.4, side: 1, name: t('Sreemangal', 'শ্রীমঙ্গল') },
    { id: 'moon-boats', x: 83.7, y: 119.9, side: -1, name: t("Cox's Bazar", 'কক্সবাজার') },
    { id: 'trawler', x: 91, y: 138.3, side: 1, name: t('Saint Martin', 'সেন্ট মার্টিন') },
  ]);
  const memories = $derived([
    { photo: memoryPhotos.trawler, when: t('1 year ago', '১ বছর আগে'), title: t('Saint Martin', 'সেন্ট মার্টিন') },
    { photo: memoryPhotos.sweets, when: t('2 years ago', '২ বছর আগে'), title: t('Turmeric night', 'গায়ে হলুদ') },
    { photo: memoryPhotos.mustard, when: t('3 years ago', '৩ বছর আগে'), title: t('Victory Day', 'বিজয় দিবস') },
    { photo: memoryPhotos.dog, when: t('5 years ago', '৫ বছর আগে'), title: t('First week home', 'বাড়িতে প্রথম সপ্তাহ') },
  ]);

  let still = $state(false);
  let mapStep = $state(0);
  let memory = $state(0);
  let chat = $state(0);
  let seenMap = $state(false),
    seenMemories = $state(false),
    seenChat = $state(false);

  $effect(() => {
    if (prefersReducedMotion()) {
      still = true;
      mapStep = 4;
      chat = 4;
    }
  });
  const beat = (active: () => boolean, tick: () => number) => () => {
    if (!active() || still) {
      return;
    }
    let timer: ReturnType<typeof setTimeout>;
    const run = (wait: number) => {
      timer = setTimeout(() => run(tick()), wait);
    };
    run(350);
    return () => clearTimeout(timer);
  };
  $effect(
    beat(
      () => seenMap,
      () => {
        mapStep = mapStep >= stops.length ? 0 : mapStep + 1;
        return mapStep === stops.length ? 4200 : mapStep === 0 ? 500 : 1150;
      },
    ),
  );
  $effect(
    beat(
      () => seenMemories,
      () => {
        memory = (memory + 1) % memories.length;
        return 3600;
      },
    ),
  );
  $effect(
    beat(
      () => seenChat,
      () => {
        chat = chat >= 4 ? 1 : chat + 1;
        return [500, 1100, 1500, 1100, 4200][chat];
      },
    ),
  );
</script>

<section class="trip" {@attach watch((visible) => (seenMap = visible))}>
  <div class="words">
    <h2>{t('Every trip, where it happened.', 'যেখানে তোলা, ছবি সেখানেই।')}</h2>
    <p>
      {t(
        'Backed up photos that know their location land on a map. Zoom in on a town and see the day again.',
        'ব্যাকআপ নেওয়া যে ছবিতে জায়গার তথ্য আছে, তা ম্যাপে বসে যায়। কোনো শহরে জুম করলেই সেদিনের ছবি।',
      )}
    </p>
  </div>
  <div class="map" aria-hidden="true">
    <svg viewBox={`-2 -2 ${mapSize.width + 4} ${mapSize.height + 4}`}>
      <path class="dots" d={mapDots} />
      <polyline
        class="route"
        points={stops.map((stop) => `${stop.x},${stop.y}`).join(' ')}
        pathLength="3"
        style:stroke-dashoffset={3 - Math.max(0, mapStep - 1)}
      />
    </svg>
    {#each stops as stop, i (stop.id)}
      <div
        class="pin"
        class:down={mapStep > i}
        class:left={stop.side < 0}
        class:low={stop.id === 'tea'}
        style:left={((stop.x + 2) / (mapSize.width + 4)) * 100 + '%'}
        style:top={((stop.y + 2) / (mapSize.height + 4)) * 100 + '%'}
      >
        <i></i>
        <figure>
          <img src={small(stop.id)} alt="" loading="lazy" />
          <figcaption>{stop.name}</figcaption>
        </figure>
      </div>
    {/each}
  </div>
</section>

<div class="pair">
  <section class="memories" {@attach watch((visible) => (seenMemories = visible))}>
    <div class="deck" aria-hidden="true">
      {#each memories as item, i (item.photo.id)}
        {const back = (i - memory + memories.length) % memories.length}
        <figure class:gone={back === memories.length - 1} style:--back={back}>
          <img
            class:live={back === 0}
            src={item.photo.src}
            alt=""
            style:object-position={item.photo.focus}
            loading="lazy"
          />
          <figcaption><small>{item.when}</small>{item.title}</figcaption>
        </figure>
      {/each}
      <div class="bars">
        {#each memories as item, i (item.photo.id)}
          <span class:done={i < memory} class:run={i === memory && seenMemories}></span>
        {/each}
      </div>
    </div>
    <h2>{t('This day, years ago.', 'আজকের দিনে, কয়েক বছর আগে।')}</h2>
    <p>
      {t(
        'Orbit brings back what you shot on this date in earlier years.',
        'আগের বছরগুলোতে এই তারিখে তোলা ছবি Orbit সামনে এনে দেয়।',
      )}
    </p>
  </section>

  <section class="share" {@attach watch((visible) => (seenChat = visible))}>
    <div class="chat" aria-hidden="true">
      <div class="bubble mine" class:in={chat >= 1}>{t('Holud photos are ready', 'হলুদের ছবি রেডি')}</div>
      <div class="bubble mine card" class:in={chat >= 2}>
        <div class="album">
          {#each ['sweets', 'curry', 'fish-rice', 'mustard', 'dog', 'palm'] as id, i (id)}
            <img src={small(id)} alt="" loading="lazy" style:--i={i} />
          {/each}
        </div>
        <span>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d={mdiLinkVariant} /></svg>
          {t('Turmeric night, 48 photos', 'গায়ে হলুদ, ৪৮টি ছবি')}
        </span>
      </div>
      <div class="bubble typing" class:in={chat === 3}><i></i><i></i><i></i></div>
      <div class="bubble" class:in={chat >= 4}>{t('Got them all, no app needed!', 'সব পেয়েছি, অ্যাপও লাগেনি!')}</div>
    </div>
    <h2>{t('Send an album as a link.', 'পুরো অ্যালবাম এক লিংকে।')}</h2>
    <p>
      {t(
        'Family can open a shared album in their browser without an account.',
        'শেয়ার করা অ্যালবাম পরিবারের সবাই ব্রাউজারেই খুলতে পারে, অ্যাকাউন্ট লাগে না।',
      )}
    </p>
  </section>
</div>

<style>
  h2 {
    font-size: clamp(2.3rem, 5vw, 4.6rem);
    font-stretch: 87%;
    font-weight: 670;
    line-height: 1;
  }
  p {
    max-width: 32rem;
    margin-top: 1.1rem;
    color: var(--muted);
    font-size: 1.18rem;
  }

  .trip {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr);
    align-items: center;
    gap: 2rem;
    padding: clamp(4rem, 9vw, 8rem) var(--edge);
    overflow-x: clip;
  }
  .map {
    position: relative;
    width: min(100%, 78svh * 0.72, 37rem);
    margin-inline: auto;
  }
  .map svg {
    display: block;
    width: 100%;
    overflow: visible;
  }
  .dots {
    fill: none;
    stroke: color-mix(in srgb, var(--accent) 38%, var(--paper));
    stroke-width: 1.35;
    stroke-linecap: round;
  }
  .route {
    fill: none;
    stroke: var(--mango);
    stroke-width: 0.9;
    stroke-dasharray: 3;
    stroke-linejoin: round;
    transition: stroke-dashoffset 900ms var(--ease-settle);
  }
  .pin {
    position: absolute;
    width: 0;
    height: 0;
  }
  .pin i {
    position: absolute;
    width: 16px;
    height: 16px;
    margin: -8px;
    border: 4px solid var(--paper);
    border-radius: 50%;
    background: var(--accent);
    scale: 0;
    transition: scale var(--spring-bouncy-duration) var(--spring-bouncy);
  }
  .pin figure {
    position: absolute;
    bottom: -30px;
    left: 22px;
    width: clamp(92px, 9.5vw, 142px);
    padding: 6px 6px 0;
    border-radius: 14px;
    background: var(--paper);
    box-shadow: 0 16px 36px -12px rgb(21 20 46 / 0.45);
    opacity: 0;
    transform: translateY(-150px) rotate(14deg) scale(1.25);
    transition:
      transform var(--spring-gentle-duration) var(--spring-gentle),
      opacity var(--motion-quick);
  }
  .pin.left figure {
    right: 22px;
    left: auto;
  }
  .pin.low figure {
    bottom: -100px;
  }
  .pin img {
    width: 100%;
    border-radius: 10px;
  }
  .pin figcaption {
    padding: 5px 2px 4px;
    font-size: 0.92rem;
    font-weight: 600;
    line-height: 1.3;
    white-space: nowrap;
  }
  .down i {
    scale: 1;
  }
  .down figure {
    opacity: 1;
    transform: rotate(-2.5deg);
  }
  .down.left figure {
    transform: rotate(3deg);
  }

  .pair {
    display: grid;
    grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
    gap: clamp(3rem, 7vw, 7rem);
    padding: clamp(2rem, 4vw, 4rem) var(--edge) clamp(3rem, 6vw, 6rem);
  }
  .pair h2 {
    margin-top: 2.6rem;
    font-size: clamp(2rem, 3.5vw, 3.3rem);
  }

  .deck {
    position: relative;
    height: clamp(330px, 36vw, 520px);
    margin-right: 13%;
  }
  .deck figure {
    position: absolute;
    inset: 0;
    z-index: calc(10 - var(--back));
    border-radius: 18px;
    overflow: hidden;
    transform: translateX(calc(var(--back) * 7%)) scale(calc(1 - var(--back) * 0.09));
    transition:
      transform 720ms var(--ease-settle),
      opacity 420ms;
    box-shadow: 0 24px 44px -22px rgb(21 20 46 / 0.6);
  }
  .deck figure.gone {
    z-index: 11;
    opacity: 0;
    transform: translateX(-34%) rotate(-9deg) scale(0.94);
  }
  .deck img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    scale: 1.02;
    transition: scale 5s linear;
  }
  .deck img.live {
    scale: 1.14;
  }
  .deck figcaption {
    position: absolute;
    inset: auto 0 0;
    padding: 4.5rem 1.4rem 1.2rem;
    background: linear-gradient(transparent, rgb(12 11 32 / 0.78));
    color: #fff;
    font-size: clamp(1.5rem, 2.4vw, 2.2rem);
    font-weight: 640;
    line-height: 1.2;
  }
  .deck small {
    display: block;
    font-size: 1.02rem;
    font-weight: 500;
  }
  .bars {
    position: absolute;
    inset: 14px 16px auto;
    z-index: 20;
    display: flex;
    gap: 6px;
  }
  .bars span {
    flex: 1;
    height: 4px;
    border-radius: 2px;
    background: linear-gradient(#fff, #fff) 0 0 / 0 100% no-repeat rgb(255 255 255 / 0.42);
  }
  .bars .done {
    background-size: 100% 100%;
  }
  .bars .run {
    animation: fill 3.6s linear forwards;
  }
  @keyframes fill {
    to {
      background-size: 100% 100%;
    }
  }

  .chat {
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    gap: 0.6rem;
    height: clamp(330px, 36vw, 520px);
    padding: 1.4rem;
    border-radius: 18px;
    background: var(--wash);
    overflow: hidden;
  }
  .bubble {
    align-self: flex-start;
    max-width: 82%;
    padding: 0.6rem 1.05rem 0.5rem;
    border-radius: 20px 20px 20px 5px;
    background: var(--paper);
    font-weight: 520;
    line-height: 1.35;
    opacity: 0;
    transform: translateY(34px) scale(0.86);
    transform-origin: 0 100%;
    transition:
      transform var(--spring-gentle-duration) var(--spring-gentle),
      opacity var(--motion-quick);
  }
  .bubble.mine {
    align-self: flex-end;
    border-radius: 20px 20px 5px;
    background: var(--accent);
    color: var(--on-accent);
    transform-origin: 100% 100%;
  }
  .bubble.in {
    opacity: 1;
    transform: none;
  }
  .bubble.card {
    width: min(82%, 21rem);
    padding: 7px 7px 0.5rem;
  }
  .bubble.card span {
    display: flex;
    align-items: center;
    gap: 0.45rem;
    padding: 0.5rem 0.5rem 0;
  }
  .album {
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    gap: 3px;
    border-radius: 14px;
    overflow: hidden;
  }
  .album img {
    width: 100%;
    aspect-ratio: 1;
    scale: 0.4;
    opacity: 0;
    transition:
      scale var(--spring-gentle-duration) var(--spring-gentle) calc(160ms + var(--i) * 75ms),
      opacity var(--motion-base) calc(160ms + var(--i) * 75ms);
  }
  .in .album img {
    scale: 1;
    opacity: 1;
  }
  .typing {
    display: flex;
    gap: 5px;
    padding: 0.95rem 1.05rem;
    margin-bottom: -3.1rem;
  }
  .typing i {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--muted);
    animation: hop 1s infinite;
  }
  .typing i:nth-child(2) {
    animation-delay: 0.14s;
  }
  .typing i:nth-child(3) {
    animation-delay: 0.28s;
  }
  @keyframes hop {
    30% {
      translate: 0 -6px;
    }
    60% {
      translate: 0 0;
    }
  }

  @media (max-width: 900px) {
    .trip,
    .pair {
      grid-template-columns: minmax(0, 1fr);
    }
    .map {
      width: min(70%, 25rem);
      margin-left: 2%;
    }
    .pin figure {
      width: clamp(80px, 21vw, 142px);
    }
    .deck,
    .chat {
      height: 92vw;
      max-height: 480px;
    }
    .pair h2 {
      margin-top: 1.8rem;
    }
  }
</style>
