<script lang="ts">
  import { prefersReducedMotion } from '#lib/gallery/motion/tokens.ts';
  import { mdiArrowLeft, mdiCheck, mdiMagnify } from '@mdi/js';
  import { onMount } from 'svelte';
  import { gigabytes } from './orbit-plan.ts';
  import { arc, blend, ease, mixColor, segment } from './orbit/film.ts';
  import { prints, sampleAlbums } from './orbit/samples.ts';

  let { bn, signedIn, canRegister }: { bn: boolean; signedIn: boolean; canRegister: boolean } = $props();
  const t = (en: string, bd: string) => (bn ? bd : en);

  /** The first prints belong to the albums that get picked. They fly to the cloud, then to the laptop. */
  const PICKED = 8;
  const PRINT = 132;
  const PHONE = { width: 296, height: 612, cell: 91, gap: 3, top: 92 };
  const LAPTOP = { width: 624, height: 372, cell: 132, gap: 4, columns: 4, top: 74 };
  const pickedBytes = sampleAlbums[0].bytes + sampleAlbums[1].bytes;

  const chapters = $derived([
    {
      title: t('Your phone’s photos, kept in orbit.', 'ফোনের সব ছবি, আপনার কক্ষপথে।'),
      text: t(
        'Orbit is a free Android gallery that works offline. Add storage when there are albums you want backed up.',
        'Orbit একটি ফ্রি অ্যান্ড্রয়েড গ্যালারি, ইন্টারনেট ছাড়াও চলে। কোনো অ্যালবামের ব্যাকআপ রাখতে চাইলে তখন স্টোরেজ নিন।',
      ),
    },
    {
      title: t('They all land in one gallery.', 'সব এসে বসে এক গ্যালারিতে।'),
      text: t(
        'Browse by date or album, with or without internet. This part is free.',
        'তারিখ বা অ্যালবাম ধরে দেখুন, ইন্টারনেট থাকুক বা না থাকুক। এটুকু ফ্রি।',
      ),
    },
    {
      title: t('You pick the albums.', 'অ্যালবাম বাছবেন আপনি।'),
      text: t(
        'Camera on, screenshots off. Nothing uploads until you say so.',
        'ক্যামেরা চালু, স্ক্রিনশট বন্ধ। আপনি না বলা পর্যন্ত কিছুই আপলোড হয় না।',
      ),
    },
    {
      title: t('Only those lift off.', 'শুধু সেগুলোই উড়াল দেয়।'),
      text: t(
        'With a storage plan, the albums you picked are copied to your cloud. The originals stay on the phone.',
        'স্টোরেজ প্ল্যান থাকলে বাছাই করা অ্যালবামের কপি ক্লাউডে যায়। মূল ছবি ফোনেই থাকে।',
      ),
    },
    {
      title: t('Open them in any browser.', 'যেকোনো ব্রাউজারে খুলুন।'),
      text: t(
        'Sign in on a computer and your backed up photos are there.',
        'কম্পিউটারে লগইন করলেই ব্যাকআপ নেওয়া ছবিগুলো পাবেন।',
      ),
    },
  ]);
  /** Where each chapter starts on the 0 to 1 scroll line. */
  const starts = [0, 0.15, 0.36, 0.55, 0.8];

  let film: HTMLElement;
  let stage: HTMLElement;
  let still = $state(false);

  onMount(() => {
    const root = film.closest<HTMLElement>('.orbit-ui');
    const find = (name: string) => stage.querySelector<HTMLElement>(`[data-part="${CSS.escape(name)}"]`)!;
    const phone = find('phone');
    const screens = find('screens');
    const planet = find('planet');
    const laptop = find('laptop');
    const rings = [find('ring-back'), find('ring-front')];
    const stars = find('stars');
    const amount = find('amount');
    const cover = find('cover');
    const moon = film.querySelector<SVGElement>('[data-part="moon"]')!;
    const cards = [...stage.querySelectorAll<HTMLElement>('.print')];
    const cells = [...stage.querySelectorAll<HTMLElement>('.cell')];
    const slots = [...stage.querySelectorAll<HTMLElement>('.slot')];
    const switches = [...stage.querySelectorAll<HTMLElement>('.switch')];
    const copies = [...film.querySelectorAll<HTMLElement>('.chapter')];

    still = prefersReducedMotion();
    let width = 0,
      height = 0,
      unit = 1,
      narrow = false,
      target = 0,
      p = 0,
      frame = 0,
      last = 0,
      seen = true,
      tiltX = 0,
      tiltY = 0;
    const pointer = { x: 0, y: 0 };

    const measure = () => {
      width = stage.clientWidth;
      height = stage.clientHeight;
      narrow = width <= 900;
      // Leave room for the prints at both ends of the ellipse inside the gallery panel.
      unit = narrow ? Math.min(width / 680, (height * 0.54) / 640) : Math.min(height / 860, width / 1730, 1.25);
      target = progress();
    };
    const progress = () => {
      const box = film.getBoundingClientRect();
      return Math.min(1, Math.max(0, -box.top / Math.max(1, box.height - height)));
    };

    const place = (node: HTMLElement, x: number, y: number, scale: number, rest = '') => {
      node.style.transform = `translate(-50%, -50%) translate(${x * unit}px, ${y * unit}px) ${rest} scale(${scale * unit})`;
    };

    function draw(now: number) {
      const time = still ? 0 : now / 1000;
      const night = ease(segment(p, 0.515, 0.555)) * (1 - ease(segment(p, 0.765, 0.8)));
      const lift = ease(segment(p, 0.54, 0.62));
      const land = ease(segment(p, 0.77, 0.86));

      // Phone: tilted while the photos circle it, flat before the first one lands.
      const flat = ease(segment(p, 0.06, 0.15));
      const phoneX = blend(blend(0, narrow ? -150 : -235, lift), narrow ? -205 : -300, land);
      const phoneY = blend(blend(0, 60, lift), narrow ? 150 : 135, land);
      const phoneScale = blend(blend(1, 0.8, lift), 0.56, land);
      const bob = Math.sin(time * 1.1) * 7 * (1 - flat);
      place(
        phone,
        phoneX,
        phoneY + bob,
        phoneScale,
        `perspective(1500px) rotateX(${tiltY * -5}deg) rotateY(${tiltX * 7 - 16 * (1 - flat)}deg) rotate(${5 * (1 - flat)}deg)`,
      );
      phone.style.zIndex = land > 0.5 ? '40' : '20';
      screens.style.transform = `translateX(${-50 * ease(segment(p, 0.35, 0.4))}%)`;
      for (const [i, node] of switches.entries()) {
        node.classList.toggle('on', i < 2 && p > 0.43 + i * 0.045);
      }

      // The first orbit, around the phone.
      const spin = time * 0.22 + p * 9;
      const wide = narrow ? 250 : 390;
      const deep = narrow ? 100 : 128;
      const slant = -0.34;
      for (const ring of rings) {
        ring.style.transform = `translate(-50%, -50%) rotate(${slant}rad) scale(${(wide / 400) * unit}, ${(deep / 128) * unit})`;
        ring.style.opacity = String(1 - ease(segment(p, 0.17, 0.3)));
      }

      // Orbit's planet: the cloud.
      const planetX = blend(narrow ? 135 : 215, narrow ? 190 : 330, land);
      const planetY = blend(blend(-620, -40, lift), narrow ? -255 : -300, land);
      const planetScale = blend(blend(0.5, 1, lift), 0.42, land);
      place(planet, planetX, planetY + Math.sin(time * 0.9) * 6, planetScale);
      planet.style.opacity = String(ease(segment(p, 0.53, 0.57)));
      stars.style.opacity = String(night);
      amount.style.opacity = String(1 - ease(segment(p, 0.76, 0.8)));
      cover.style.opacity = String(1 - ease(segment(p, 0.1, 0.16)));

      const rise = ease(segment(p, 0.78, 0.87));
      laptop.style.opacity = String(ease(segment(p, 0.78, 0.81)));
      const laptopX = narrow ? 0 : 30;
      const laptopY = blend(760, narrow ? 20 : 10, rise);
      const laptopScale = narrow ? 0.78 : 0.96;
      place(laptop, laptopX, laptopY, laptopScale);

      let arrived = 0;
      for (const [i, card] of cards.entries()) {
        const angle = (i / cards.length) * Math.PI * 2 + spin;
        const depth = Math.sin(angle);
        const flatX = Math.cos(angle) * wide;
        const flatY = depth * deep;
        let x = flatX * Math.cos(slant) - flatY * Math.sin(slant);
        let y = flatX * Math.sin(slant) + flatY * Math.cos(slant);
        let scale = 0.62 + 0.34 * ((depth + 1) / 2);
        let turn = Math.sin(i * 2.4) * 9;
        // Stack nearer prints above their neighbours on both arcs. Keep the phone
        // (20) and the front orbit line (25) between the two groups.
        const depthStep = Math.round(Math.asin(depth) * (cards.length / Math.PI));
        let layer = (depth > 0 ? 26 : 18) + depthStep;
        let opacity = 1;

        // Into the phone's grid.
        const landing = ease(segment(p, 0.15 + i * 0.0085, 0.23 + i * 0.0085));
        if (landing > 0) {
          const column = i % 3;
          const row = Math.floor(i / 3);
          const step = PHONE.cell + PHONE.gap;
          const toX = phoneX + (column - 1) * step * phoneScale;
          const toY = phoneY + (PHONE.top + row * step + PHONE.cell / 2 - PHONE.height / 2) * phoneScale;
          x = blend(x, toX, landing);
          y = blend(y, toY, landing) - arc(landing) * 70;
          scale = blend(scale, (PHONE.cell / PRINT) * phoneScale, landing);
          turn = blend(turn, 0, landing);
          layer = landing > 0.15 ? 39 : layer;
        }
        const inPhone = landing >= 1;
        cells[i].style.opacity = inPhone ? '1' : '0';
        opacity = inPhone ? 0 : 1;

        // Out to the planet, where the picked ones keep circling.
        if (i < PICKED) {
          const flying = ease(segment(p, 0.585 + i * 0.012, 0.665 + i * 0.012));
          if (flying > 0) {
            const around = (i / PICKED) * Math.PI * 2 + time * 0.35 + p * 6;
            const near = Math.sin(around);
            const orbitX = Math.cos(around) * 218 * planetScale;
            const orbitY = near * 74 * planetScale;
            const lean = -0.5;
            const cloudX = planetX + orbitX * Math.cos(lean) - orbitY * Math.sin(lean);
            const cloudY = planetY + orbitX * Math.sin(lean) + orbitY * Math.cos(lean);
            const fromX = phoneX + 20;
            const fromY = phoneY + (-120 + (i % 2) * 78) * phoneScale;
            x = blend(fromX, cloudX, flying);
            y = blend(fromY, cloudY, flying) - arc(flying) * 170;
            scale = blend(0.3, (0.42 + near * 0.08) * planetScale, flying) + arc(flying) * 0.38;
            turn = arc(flying) * (i % 2 ? 26 : -26);
            layer = flying < 1 || near > 0 ? 32 : 18;
            opacity = Math.min(1, flying * 9);
            arrived += flying;
          }
          const opening = ease(segment(p, 0.83 + i * 0.009, 0.9 + i * 0.009));
          if (opening > 0) {
            const step = LAPTOP.cell + LAPTOP.gap;
            const column = i % LAPTOP.columns;
            const row = Math.floor(i / LAPTOP.columns);
            const toX = laptopX + (column - (LAPTOP.columns - 1) / 2) * step * laptopScale;
            const toY = laptopY + (LAPTOP.top + row * step + LAPTOP.cell / 2 - LAPTOP.height / 2) * laptopScale;
            x = blend(x, toX, opening);
            y = blend(y, toY, opening) - arc(opening) * 60;
            scale = blend(scale, (LAPTOP.cell / PRINT) * laptopScale, opening);
            turn = blend(turn, 0, opening);
            layer = 32;
            opacity = opening >= 1 ? 0 : 1;
          }
          slots[i].style.opacity = opening >= 1 ? '1' : '0';
        }

        card.style.opacity = String(opacity);
        card.style.zIndex = String(layer);
        place(card, x + tiltX * (layer > 20 ? 12 : -8), y + tiltY * (layer > 20 ? 8 : -6), scale, `rotate(${turn}deg)`);
      }
      amount.textContent = gigabytes((pickedBytes * arrived) / PICKED, bn, 1);

      for (const [i, copy] of copies.entries()) {
        const enter = i === 0 ? 1 : ease(segment(p, starts[i], starts[i] + 0.035));
        const leave = i === copies.length - 1 ? 0 : ease(segment(p, starts[i + 1] - 0.035, starts[i + 1]));
        const visible = enter * (1 - leave);
        copy.style.opacity = String(visible);
        copy.style.visibility = visible < 0.01 ? 'hidden' : 'visible';
        copy.style.setProperty('--shift', String((1 - enter) * 46 - leave * 46));
      }
      moon.style.transform = `rotate(${p * 360}deg)`;

      root?.style.setProperty('--sky', night > 0 ? mixColor(night) : '');
    }

    const loop = (now: number) => {
      p += (target - p) * (1 - Math.exp((-Math.min(now - last, 100) / 1000) * 7));
      last = now;
      if (Math.abs(target - p) < 0.0002) {
        p = target;
      }
      tiltX += (pointer.x - tiltX) * 0.06;
      tiltY += (pointer.y - tiltY) * 0.06;
      draw(now);
      frame = seen && !still ? requestAnimationFrame(loop) : 0;
    };
    const start = () => {
      if (!frame && seen && !still) {
        frame = requestAnimationFrame(loop);
      }
    };
    const onscroll = () => {
      target = still ? 0 : progress();
      start();
    };
    const onpointer = (event: PointerEvent) => {
      if (event.pointerType === 'mouse') {
        pointer.x = event.clientX / width - 0.5;
        pointer.y = event.clientY / height - 0.5;
      }
    };
    const sizes = new ResizeObserver(() => {
      measure();
      draw(performance.now());
    });
    const sight = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting;
      if (!seen) {
        // The rest of the page always gets the ordinary background back.
        root?.style.removeProperty('--sky');
      }
      start();
    });

    measure();
    p = target = still ? 0 : progress();
    draw(performance.now());
    sizes.observe(stage);
    sight.observe(film);
    addEventListener('scroll', onscroll, { passive: true });
    addEventListener('pointermove', onpointer, { passive: true });
    start();
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      removeEventListener('scroll', onscroll);
      removeEventListener('pointermove', onpointer);
      root?.style.removeProperty('--sky');
    };
  });

  const starField = Array.from({ length: 90 }, (_, i) => {
    const x = (i * 61.803) % 100;
    const y = (i * 37.17) % 100;
    return `radial-gradient(circle at ${x}% ${y}%, rgb(var(--star) / ${0.35 + (i % 5) * 0.13}) ${i % 7 === 0 ? 1.4 : 0.8}px, transparent ${i % 7 === 0 ? 2 : 1.3}px)`;
  }).join(',');
</script>

{#snippet icon(path: string, size: number)}
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d={path} /></svg>
{/snippet}

<section class="film" class:still bind:this={film}>
  <div class="pin">
    <div class="copy">
      {#each chapters as chapter, i (i)}
        <div class="chapter" class:first={i === 0}>
          {#if i === 0}
            <h1>{chapter.title}</h1>
          {:else}
            <h2>{chapter.title}</h2>
          {/if}
          <p>{chapter.text}</p>
          {#if i === 0}
            <div class="actions">
              <a class="btn solid" href={signedIn ? '/photos' : canRegister ? '/register' : '/auth/login'}>
                {signedIn
                  ? t('Open my photos', 'আমার ছবি খুলুন')
                  : canRegister
                    ? t('Create an account', 'অ্যাকাউন্ট খুলুন')
                    : t('Sign in', 'লগইন')}
              </a>
              <a class="btn" href="#plans">{t('See plans', 'প্ল্যান দেখুন')}</a>
            </div>
          {/if}
        </div>
      {/each}
    </div>

    <div class="stage" bind:this={stage} aria-hidden="true">
      <div class="stars" data-part="stars" style:background-image={starField}></div>

      <svg class="path back" data-part="ring-back" viewBox="-420 -148 840 296" width="840" height="296">
        <path d="M-400 0A400 128 0 0 1 400 0" />
      </svg>
      <svg class="path front" data-part="ring-front" viewBox="-420 -148 840 296" width="840" height="296">
        <path d="M-400 0A400 128 0 0 0 400 0" />
      </svg>

      <div class="phone" data-part="phone">
        <div class="glass">
          <div class="screens" data-part="screens">
            <div class="screen">
              <div class="bar"><b>{t('Photos', 'ছবি')}</b>{@render icon(mdiMagnify, 21)}</div>
              <small>{t('December 2026', 'ডিসেম্বর ২০২৬')}</small>
              <div class="cells">
                {#each prints as print (print.id)}<img class="cell" src={print.src} alt="" />{/each}
              </div>
            </div>
            <div class="screen">
              <div class="bar">{@render icon(mdiArrowLeft, 21)}<b>{t('What to back up', 'কী ব্যাকআপ হবে')}</b></div>
              {#each sampleAlbums as album (album.id)}
                <div class="album">
                  <img src={album.cover} alt="" />
                  <span>{t(album.en, album.bn)}<small>{gigabytes(album.bytes, bn)}</small></span>
                  <i class="switch">{@render icon(mdiCheck, 15)}</i>
                </div>
              {/each}
              <div class="summary">
                <span>
                  {t('2 albums', '২টি অ্যালবাম')}<small>{gigabytes(pickedBytes, bn)}</small>
                </span>
                <b>{t('Done', 'হয়েছে')}</b>
              </div>
            </div>
          </div>
          <img class="cover" data-part="cover" src="/orbit-preview/dusk.webp" alt="" />
        </div>
      </div>

      <div class="planet" data-part="planet">
        <svg viewBox="-260 -170 520 340" width="520" height="340">
          <g transform="rotate(-28.6)">
            <path class="belt" d="M-218 0A218 74 0 0 1 218 0" />
          </g>
          <circle r="112" />
          <g transform="rotate(-28.6)">
            <path class="belt" d="M-218 0A218 74 0 0 0 218 0" />
          </g>
        </svg>
        <strong data-part="amount"></strong>
      </div>

      <div class="laptop" data-part="laptop">
        <div class="window">
          <div class="address"><i></i><i></i><i></i><span>storage.devxbd.com/photos</span></div>
          <div class="slots">
            {#each prints.slice(0, PICKED) as print (print.id)}<img class="slot" src={print.src} alt="" />{/each}
          </div>
        </div>
        <div class="deck"></div>
      </div>

      {#each prints as print, i (print.id)}
        <img
          class="print"
          src={print.src}
          alt=""
          width={PRINT}
          height={PRINT}
          fetchpriority={i < 6 ? 'high' : 'auto'}
        />
      {/each}
    </div>

    <svg class="progress" viewBox="-32 -32 64 64" width="64" height="64" aria-hidden="true">
      <circle r="24" class="track" />
      <circle r="9" class="core" />
      <g data-part="moon"><circle cy="-24" r="5" class="moon" /></g>
    </svg>
  </div>
</section>

<style>
  .film {
    position: relative;
    height: 720vh;
    margin-top: calc(var(--head) * -1);
  }
  .pin {
    position: sticky;
    top: 0;
    height: 100vh;
    height: 100svh;
    overflow: clip;
    background: var(--sky, var(--paper));
    color: var(--ink);
  }

  .copy {
    position: absolute;
    inset: var(--head) auto 0 0;
    z-index: 50;
    width: min(43cqi, 46rem);
    padding-left: var(--edge);
    pointer-events: none;
  }
  .chapter {
    position: absolute;
    top: 50%;
    right: 0;
    left: var(--edge);
    translate: 0 calc(-50% + var(--shift, 0) * 1px);
    pointer-events: auto;
  }
  .chapter:not(.first) {
    opacity: 0;
  }
  .chapter :is(h1, h2) {
    font-size: clamp(2.2rem, min(4.4cqi, 7svh), 4rem);
    font-weight: 500;
    letter-spacing: -0.025em;
    line-height: 1.1;
  }
  :global([lang='bn']) .chapter :is(h1, h2) {
    font-size: clamp(2rem, min(4cqi, 7svh), 3.5rem);
    letter-spacing: 0;
    line-height: 1.2;
  }
  .chapter p {
    max-width: 25rem;
    margin-top: 1.25rem;
    color: var(--muted);
    font-size: clamp(1rem, 1.5cqi, 1.125rem);
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.7rem;
    margin-top: 1.9rem;
  }

  .stage {
    position: absolute;
    inset: 0;
  }
  .stars {
    position: absolute;
    inset: 0;
    opacity: 0;
    /* Fainter behind the words. */
    mask-image: linear-gradient(to right, rgb(0 0 0 / 0.3) 38%, #000 52%);
  }
  .stage > :not(.stars) {
    position: absolute;
    top: 53%;
    left: 71%;
    will-change: transform, opacity;
  }
  .path {
    max-width: none;
  }
  .path.back {
    z-index: 5;
  }
  .path.front {
    z-index: 25;
  }
  .path path {
    fill: none;
    stroke: color-mix(in srgb, var(--accent) 34%, transparent);
    stroke-width: 1.5;
    vector-effect: non-scaling-stroke;
  }

  .print {
    width: 132px;
    max-width: none;
    height: 132px;
    border-radius: 12px;
    box-shadow: 0 14px 30px -10px rgb(12 29 54 / 0.42);
  }

  .phone {
    z-index: 20;
    width: 296px;
    height: 612px;
    padding: 7px;
    border-radius: 44px;
    background: #0c1d36;
    box-shadow:
      inset 0 0 0 1.5px #5278a0,
      0 40px 70px -28px rgb(12 29 54 / 0.55);
  }
  .glass {
    width: 100%;
    height: 100%;
    border-radius: 37px;
    background: #fff;
    color: #0c1d36;
    overflow: hidden;
  }
  .glass {
    position: relative;
  }
  .cover {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    object-position: 64% 50%;
  }
  .summary {
    position: absolute;
    bottom: 14px;
    left: calc(50% + 12px);
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 258px;
    padding: 10px 10px 10px 16px;
    border-radius: 20px;
    background: #edf4fc;
    font-weight: 640;
    line-height: 1.2;
  }
  .summary small {
    display: block;
    color: #475c75;
    font-weight: 450;
  }
  .summary b {
    padding: 10px 18px 8px;
    border-radius: 20px;
    background: #123667;
    color: #fff;
    font-weight: 600;
  }
  .screens {
    position: relative;
    display: flex;
    width: 200%;
    height: 100%;
  }
  .screen {
    width: 50%;
    height: 100%;
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 0.7rem;
    height: 58px;
    padding: 14px 18px 0;
    font-size: 1.16rem;
  }
  .screen:first-child .bar {
    justify-content: space-between;
  }
  .screen > small {
    display: block;
    height: 27px;
    padding: 3px 18px;
    color: #475c75;
    font-size: 0.85rem;
    line-height: 1.4;
  }
  .cells {
    display: grid;
    grid-template-columns: repeat(3, 91px);
    gap: 3px;
    justify-content: center;
  }
  .cell {
    width: 91px;
    height: 91px;
    border-radius: 3px;
    opacity: 0;
  }
  .album {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding: 9px 16px;
    font-weight: 600;
    line-height: 1.25;
  }
  .album:first-of-type {
    margin-top: 16px;
  }
  .album img {
    width: 58px;
    height: 58px;
    border-radius: 12px;
    object-fit: cover;
  }
  .album span {
    flex: 1;
    font-size: 0.98rem;
  }
  .album small {
    display: block;
    color: #475c75;
    font-weight: 450;
  }
  .switch {
    display: flex;
    width: 46px;
    height: 27px;
    padding: 3px;
    border-radius: 14px;
    background: #c3d3e6;
    transition: background-color var(--motion-base);
  }
  .switch :global(svg) {
    width: 21px;
    height: 21px;
    padding: 3px;
    border-radius: 50%;
    background: #fff;
    color: transparent;
    transition:
      translate var(--spring-snappy-duration) var(--spring-snappy),
      color var(--motion-base);
  }
  .switch:global(.on) {
    background: #123667;
  }
  .switch:global(.on) :global(svg) {
    translate: 19px 0;
    color: #123667;
  }

  .planet {
    z-index: 15;
    display: grid;
    place-items: center;
    opacity: 0;
  }
  .planet svg {
    grid-area: 1 / 1;
    max-width: none;
    overflow: visible;
  }
  .planet circle {
    fill: var(--accent);
  }
  .belt {
    fill: none;
    stroke: var(--ring);
    stroke-width: 7;
    stroke-linecap: round;
  }
  .planet strong {
    grid-area: 1 / 1;
    z-index: 1;
    margin-top: -46px;
    color: var(--on-accent);
    font-size: 2.5rem;
    font-weight: 500;
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }

  .laptop {
    z-index: 28;
  }
  .window {
    width: 624px;
    height: 372px;
    border: 9px solid #0c1d36;
    border-radius: 18px 18px 0 0;
    background: #fff;
    overflow: hidden;
  }
  .address {
    display: flex;
    align-items: center;
    gap: 7px;
    height: 44px;
    padding: 0 14px;
    background: #edf4fc;
    color: #475c75;
    font-size: 0.9rem;
  }
  .address i {
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: #b8cce3;
  }
  .address span {
    flex: 1;
    margin-left: 10px;
    padding: 3px 14px 1px;
    border-radius: 8px;
    background: #fff;
  }
  .slots {
    display: grid;
    grid-template-columns: repeat(4, 132px);
    gap: 4px;
    justify-content: center;
    padding-top: 21px;
  }
  .slot {
    width: 132px;
    height: 132px;
    border-radius: 5px;
    opacity: 0;
  }
  .deck {
    width: 740px;
    height: 20px;
    margin: 0 -58px;
    border-radius: 3px 3px 16px 16px;
    background: linear-gradient(#27476b, #0c1d36);
    box-shadow: 0 34px 44px -20px rgb(12 29 54 / 0.5);
  }

  .progress {
    position: absolute;
    right: var(--edge);
    bottom: 1.6rem;
    z-index: 50;
  }
  .progress .track {
    fill: none;
    stroke: color-mix(in srgb, var(--muted) 45%, transparent);
    stroke-width: 1.5;
  }
  .progress .core {
    fill: var(--accent);
  }
  .progress .moon {
    fill: var(--mango);
  }

  @container orbit (max-width: 900px) {
    .copy {
      inset: var(--head) 0 auto 0;
      width: auto;
      height: 38svh;
      padding: 0;
    }
    .chapter {
      top: 1.1rem;
      right: var(--edge);
      translate: 0 calc(var(--shift, 0) * 1px);
    }
    .chapter :is(h1, h2) {
      font-size: clamp(1.625rem, min(8cqi, 4.4svh), 2.75rem);
    }
    :global([lang='bn']) .chapter :is(h1, h2) {
      font-size: clamp(1.5rem, min(7cqi, 4.4svh), 2.6rem);
    }
    .chapter p {
      margin-top: 0.8rem;
      font-size: 1rem;
      line-height: 1.45;
    }
    .actions {
      margin-top: 1rem;
    }
    .stars {
      mask-image: linear-gradient(transparent 30%, #000 42%);
    }
    .stage > :not(.stars) {
      top: 68%;
      left: 50%;
    }
    .progress {
      right: 0.6rem;
      bottom: 0.6rem;
      width: 48px;
      height: 48px;
    }
  }

  /* Reduced motion: the opening picture, then the same story as plain text. */
  .still {
    height: auto;
    margin-top: 0;
  }
  .still .pin {
    position: relative;
    height: auto;
  }
  .still .stage {
    height: calc(100svh - var(--head));
  }
  .still .laptop {
    display: none;
  }
  .still .copy {
    display: grid;
    grid-template-columns: 1fr 1fr;
    column-gap: 4rem;
    position: static;
    width: auto;
    height: auto;
    padding-right: var(--edge);
    padding-bottom: 3rem;
  }
  .still .chapter {
    position: relative;
    inset: auto;
    max-width: 40rem;
    translate: none;
    opacity: 1 !important;
    visibility: visible !important;
  }
  .still .chapter.first {
    display: grid;
    grid-column: 1 / -1;
    align-content: center;
    width: 40%;
    min-height: calc(100svh - var(--head));
  }
  .still .chapter:not(.first) {
    padding-block: 1.6rem;
  }
  .still .chapter h2 {
    font-size: var(--title);
  }
  .still .progress {
    display: none;
  }
  @container orbit (max-width: 900px) {
    .still .chapter.first {
      width: auto;
      min-height: calc(100svh - var(--head));
      align-content: start;
    }
    .still .copy {
      display: block;
      padding-left: var(--edge);
    }
  }
</style>
