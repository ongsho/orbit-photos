<script lang="ts">
  import { authManager } from '#lib/managers/auth-manager.svelte.ts';
  import { onMount, type Snippet } from 'svelte';
  import { page } from '$app/state';
  import OrbitAccess from './OrbitAccess.svelte';
  import OrbitAccount from './OrbitAccount.svelte';
  import OrbitAlbums from './OrbitAlbums.svelte';
  import OrbitHero from './OrbitHero.svelte';
  import OrbitPages from './OrbitPages.svelte';
  import OrbitPlans from './OrbitPlans.svelte';
  import OrbitScenes from './OrbitScenes.svelte';
  import type { Plan, Rights } from './orbit-plan.ts';
  import { orbitLanguage } from './orbit/language.svelte.ts';
  import './orbit/orbit.css';
  import { closingPhoto } from './orbit/samples.ts';

  let { children }: { children?: Snippet } = $props();
  type Catalog = {
    gateways: { provider: string; mode: string }[];
    config: { name: string; source: string; support: string; apk: string; company: string; timezone: string };
    registrationOpen: boolean;
    plans: Plan[];
  };
  let catalog = $state<Catalog>(),
    rights = $state<Rights>(),
    emailEnabled = $state<boolean>(),
    error = $state(false),
    need = $state(0);

  const bn = $derived(orbitLanguage.bn);
  const t = orbitLanguage.t;
  const route = $derived(page.url.pathname);
  const home = $derived(route === '/');
  const account = $derived(route.startsWith('/account'));
  const verify = $derived(['/verify-email', '/reset-password'].includes(route));
  const access = $derived(verify || route === '/register' || route === '/forgot-password');

  async function api(path: string) {
    const response = await fetch('/api/orbit/' + path, { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(String(response.status));
    }
    return response.json();
  }
  onMount(() => {
    void api('plans')
      .then((data) => (catalog = data))
      .catch(() => (error = true));
    if (route === '/register' || route === '/forgot-password' || home) {
      void fetch('/api/server/features', { cache: 'no-store' })
        .then(async (r) => {
          if (!r.ok) {
            throw new Error(`Request failed: ${r.status}`);
          }
          const features = await r.json();
          emailEnabled = features.email === true;
        })
        .catch(() => {
          if (!home) {
            error = true;
          }
        });
    }
    if (account && route !== '/account/devices' && route !== '/account/billing') {
      void api('entitlements')
        .then((data) => (rights = data))
        .catch(() => (error = true));
    }
  });
</script>

{#snippet failure()}
  {#if error}
    <p class="notice" role="alert">
      {t(
        'Request failed. Check your connection or sign in and try again.',
        'অনুরোধ ব্যর্থ হয়েছে। সংযোগ পরীক্ষা করুন অথবা লগইন করে আবার চেষ্টা করুন।',
      )}
    </p>
  {/if}
{/snippet}

{#if access}
  <OrbitAccess {route} {verify} registrationOpen={catalog?.registrationOpen} {emailEnabled} notice={failure} />
{:else}
  <div class="orbit-ui" lang={bn ? 'bn' : 'en'}>
    <header class="site-head">
      <a class="brand" href="/">
        <img src="/orbit.svg?v=cb01eba" alt="" width="34" height="34" />{catalog?.config.name ?? 'Orbit Photos'}
      </a>
      <nav aria-label={t('Main', 'প্রধান')}>
        {#if home}
          <a href="#albums">{t('Backup', 'ব্যাকআপ')}</a>
          <a href="#plans">{t('Pricing', 'মূল্য')}</a>
          <a href="#faq">{t('Questions', 'প্রশ্নোত্তর')}</a>
          <a href="#android">{t('Download APK', 'এপিকে ডাউনলোড')}</a>
        {:else}
          <a href="/pricing" aria-current={route === '/pricing' ? 'page' : undefined}>{t('Pricing', 'মূল্য')}</a>
          <a href="/download" aria-current={route === '/download' ? 'page' : undefined}>
            {t('Download APK', 'এপিকে ডাউনলোড')}
          </a>
        {/if}
      </nav>
      <button type="button" class="language" onclick={() => orbitLanguage.toggle()}>{bn ? 'English' : 'বাংলা'}</button>
      {#if authManager.authenticated}
        <a class="btn" href="/account">{t('Account', 'অ্যাকাউন্ট')}</a>
      {:else if catalog && !catalog.registrationOpen}
        <a class="btn" href="/setup">{t('Setup', 'সেটআপ')}</a>
      {:else}
        <a class="btn" href="/auth/login">{t('Sign in', 'লগইন')}</a>
      {/if}
    </header>

    <main class:page={!home}>
      {@render failure()}
      {#if account}
        <OrbitAccount {route} {rights} {bn} zone={catalog?.config.timezone ?? 'Asia/Dhaka'} {children} />
      {/if}
      {#if home}
        <OrbitHero
          {bn}
          signedIn={authManager.authenticated}
          canRegister={!!catalog?.registrationOpen && emailEnabled === true}
        />
        <OrbitScenes {bn} />
        <OrbitAlbums {bn} plans={catalog?.plans ?? []} bind:need />
      {/if}
      {#if home || route === '/pricing' || route === '/account/subscription'}
        <div class:band={home} class:below={account}>
          <OrbitPlans
            {bn}
            {rights}
            need={home ? need : 0}
            plans={catalog?.plans ?? []}
            gateways={catalog?.gateways ?? []}
            ready={!!catalog || error}
            canPay={route === '/account/subscription'}
          />
        </div>
      {/if}
      {#if home}
        <section id="faq" class="band">
          <h2>{t('Questions people ask', 'যা অনেকে জানতে চান')}</h2>
          <div>
            <details>
              <summary>{t('Does media access start backup?', 'অনুমতি দিলেই কি ব্যাকআপ শুরু হয়?')}</summary>
              <p>
                {t(
                  'No. Media permission lets the gallery display local photos and videos. Backup requires a paid plan and your consent.',
                  'না। অনুমতি দিলে স্থানীয় ছবি ও ভিডিও দেখা যায়। ব্যাকআপের জন্য পেইড প্ল্যান এবং আপনার সম্মতি দরকার।',
                )}
              </p>
            </details>
            <details>
              <summary>{t('What happens when a plan expires?', 'মেয়াদ শেষ হলে কী হয়?')}</summary>
              <p>
                {t('New uploads stop. Your phone keeps its originals.', 'নতুন আপলোড বন্ধ হয়। মূল ফাইল ফোনেই থাকে।')}
              </p>
            </details>
            <details>
              <summary>
                {t('Can this website see the photos on my phone?', 'এই ওয়েবসাইট কি আমার ফোনের ছবি দেখতে পায়?')}
              </summary>
              <p>
                {t(
                  'No. Photos that are only on your phone open only in the Android app. The website shows what you have backed up.',
                  'না। যে ছবি শুধু ফোনে আছে তা শুধু অ্যান্ড্রয়েড অ্যাপেই খোলে। ওয়েবসাইটে দেখা যায় ব্যাকআপ নেওয়া ছবি।',
                )}
              </p>
            </details>
          </div>
        </section>
      {/if}
      {#if home || route === '/download'}
        <section id="android">
          <img src={closingPhoto.src} alt={t(closingPhoto.en, closingPhoto.bn)} loading="lazy" />
          <div>
            <h2>{t('Get the Android app', 'অ্যান্ড্রয়েড অ্যাপ নিন')}</h2>
            {#if catalog?.config.apk}
              <a class="btn" href={catalog.config.apk} download data-sveltekit-reload>
                {t('Download APK', 'এপিকে ডাউনলোড')}
              </a>
            {:else}
              <p>
                {t(
                  'The Android app is in private testing. Public downloads are not available yet.',
                  'অ্যান্ড্রয়েড অ্যাপটি পরীক্ষাধীন। সবার জন্য ডাউনলোড এখনও চালু হয়নি।',
                )}
              </p>
            {/if}
          </div>
        </section>
      {/if}
      <OrbitPages {route} config={catalog?.config} />
    </main>

    <footer>
      <span>{catalog?.config.company}</span>
      <a href="/pricing">{t('Pricing', 'মূল্য')}</a>
      <a href="/download">{t('Download APK', 'এপিকে ডাউনলোড')}</a>
      <a href="/privacy">{t('Privacy', 'গোপনীয়তা')}</a>
      <a href="/terms">{t('Terms', 'শর্তাবলি')}</a>
      <a href="/refund">{t('Refunds', 'ফেরত')}</a>
      <a href="/source">{t('Source', 'সোর্স')}</a>
      <a href="/contact">{t('Contact', 'যোগাযোগ')}</a>
    </footer>
  </div>
{/if}

<style>
  .orbit-ui {
    display: flex;
    flex-direction: column;
    min-height: 100dvh;
  }
  header {
    display: flex;
    align-items: center;
    gap: 1.6rem;
    position: sticky;
    top: 0;
    z-index: 60;
    min-height: var(--head);
    padding: 0.6rem var(--edge);
    background: var(--sky, var(--paper));
    color: var(--ink);
    transition: color var(--motion-base);
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 0.65rem;
    margin-right: auto;
    font-size: 1.32rem;
    font-weight: 680;
    letter-spacing: -0.015em;
    white-space: nowrap;
  }
  .brand img {
    transition: rotate var(--spring-gentle-duration) var(--spring-gentle);
  }
  .brand:hover img {
    rotate: 38deg;
  }
  nav {
    display: flex;
    gap: 1.8rem;
  }
  nav a,
  .language,
  footer {
    color: var(--muted);
    font-weight: 540;
  }
  nav a {
    background: linear-gradient(currentColor, currentColor) 0 100% / 0 1.5px no-repeat;
    transition: background-size var(--motion-base) var(--ease-settle);
  }
  nav a:is(:hover, [aria-current]) {
    background-size: 100% 1.5px;
    color: var(--ink);
  }
  .language {
    min-height: 44px;
    cursor: pointer;
  }
  .language:hover,
  footer a:hover {
    color: var(--ink);
  }
  header .btn {
    min-height: 44px;
  }

  main {
    flex: 1;
  }
  main.page {
    width: 100%;
    max-width: 1240px;
    margin: 0 auto;
    padding: clamp(1.5rem, 4vw, 3.5rem) var(--edge) 5rem;
  }
  .band {
    padding: clamp(2rem, 4vw, 3.5rem) var(--edge);
  }
  .below {
    margin-top: 3.5rem;
  }
  #faq {
    display: grid;
    grid-template-columns: minmax(0, 5fr) minmax(0, 6fr);
    gap: 1.5rem clamp(2rem, 8vw, 8rem);
    padding-bottom: clamp(3.5rem, 6vw, 5.5rem);
  }
  details {
    interpolate-size: allow-keywords;
    border-bottom: 1px solid var(--line);
  }
  details::details-content {
    height: 0;
    overflow: clip;
    transition:
      height var(--motion-slow) var(--ease-settle),
      content-visibility var(--motion-slow) allow-discrete;
  }
  details[open]::details-content {
    height: auto;
  }
  summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 1.05rem 0 0.95rem;
    font-size: 1.22rem;
    font-weight: 580;
    line-height: 1.35;
    list-style: none;
    cursor: pointer;
  }
  summary::-webkit-details-marker {
    display: none;
  }
  summary::after {
    content: '';
    flex: none;
    width: 11px;
    height: 11px;
    margin-right: 4px;
    border: solid var(--accent);
    border-width: 0 2.5px 2.5px 0;
    rotate: 45deg;
    transition: rotate var(--spring-snappy-duration) var(--spring-snappy);
  }
  details[open] summary::after {
    rotate: 225deg;
  }
  details p {
    max-width: 60ch;
    padding-bottom: 1.4rem;
    color: var(--muted);
  }

  #android {
    position: relative;
    display: grid;
    align-items: end;
    min-height: min(82svh, 780px);
    overflow: clip;
    color: #fff;
  }
  #android img {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    object-fit: cover;
    filter: brightness(0.72);
  }
  #android div {
    position: relative;
    max-width: 44rem;
    padding: clamp(1.5rem, 4vw, 4rem) var(--edge);
  }
  #android h2 {
    font-size: clamp(2.3rem, 5.4vw, 4.8rem);
    font-stretch: 88%;
  }
  #android p {
    max-width: 32rem;
    margin-top: 0.9rem;
    font-size: 1.2rem;
  }
  #android .btn {
    margin-top: 1.4rem;
    border-color: #fff;
    background: #fff;
    color: #0c1d36;
  }
  .page #android {
    border-radius: 14px;
  }
  @supports (animation-timeline: view()) {
    @media (prefers-reduced-motion: no-preference) {
      main:not(.page) #android {
        animation: open linear both;
        animation-timeline: view();
        animation-range: entry 0% entry 65%;
      }
      main:not(.page) #android img {
        animation: approach linear both;
        animation-timeline: view();
        animation-range: entry 0% exit 0%;
      }
    }
  }
  @keyframes open {
    from {
      clip-path: inset(14% 16% 0 round 18px);
    }
    to {
      clip-path: inset(0 round 0);
    }
  }
  @keyframes approach {
    from {
      scale: 1.25;
    }
  }

  footer {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem 1.6rem;
    padding: 1.8rem var(--edge);
  }
  footer span {
    margin-right: auto;
    color: var(--ink);
  }

  @media (max-width: 900px) {
    header {
      gap: 1rem;
    }
    nav {
      display: none;
    }
    #faq {
      grid-template-columns: minmax(0, 1fr);
    }
    footer span {
      width: 100%;
    }
  }
  @media (max-width: 380px) {
    header {
      gap: 0.7rem;
    }
    .brand {
      gap: 0.4rem;
      font-size: 1.1rem;
    }
    .brand img {
      width: 28px;
      height: 28px;
    }
    header .btn {
      padding-inline: 0.85rem;
    }
  }
</style>
