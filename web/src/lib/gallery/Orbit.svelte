<script lang="ts">
  import { authManager } from '#lib/managers/auth-manager.svelte.ts';
  import { Button } from '@immich/ui';
  import { onMount, type Snippet } from 'svelte';
  import { page } from '$app/state';
  import OrbitAccount from './OrbitAccount.svelte';
  import OrbitHero from './OrbitHero.svelte';
  import { money as price, type Plan, type Rights } from './orbit-plan.ts';

  let { children }: { children?: Snippet } = $props();
  let emailEnabled = $state<boolean>(),
    issue = $state('');
  type Catalog = {
    gateways: { provider: string; mode: string }[];
    config: { name: string; source: string; support: string; apk: string; company: string; timezone: string };
    registrationOpen: boolean;
    plans: Plan[];
  };
  let catalog = $state<Catalog>(),
    rights = $state<Rights>(),
    error = $state(false),
    sent = $state(false),
    busy = $state(false);
  let provider = $state(''),
    code = $state('');
  const names: Record<string, string> = { bkash: 'bKash', sslcommerz: 'SSLCommerz', eps: 'EPS' };
  async function checkout(event: SubmitEvent) {
    event.preventDefault();
    busy = true;
    error = false;
    try {
      const fields = Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement));
      const result = await api('checkout', { address: '', city: '', postcode: '', ...fields, provider, code, months });
      location.assign(result.url);
    } catch {
      error = true;
    } finally {
      busy = false;
    }
  }
  let bn = $state(false),
    months = $state(1),
    token = $state('');
  const route = $derived(page.url.pathname);
  const home = $derived(route === '/');
  const account = $derived(route.startsWith('/account'));
  const verify = $derived(['/verify-email', '/reset-password'].includes(route));
  const t = (en: string, bd: string) => (bn ? bd : en);
  const gb = (bytes: number) =>
    new Intl.NumberFormat(bn ? 'bn-BD' : 'en', { maximumFractionDigits: 3 }).format(bytes / 1e9) + ' GB';
  async function api(path: string, body?: object) {
    const response = await fetch('/api/orbit/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  }
  onMount(() => {
    bn = localStorage.getItem('orbit-language') === 'bn';
    if (verify) {
      token = location.hash.slice(1);
      history.replaceState(history.state, '', location.pathname);
    }
    void api('plans')
      .then((data) => (catalog = data))
      .catch(() => (error = true));
    if (route === '/register' || route === '/forgot-password' || home) {
      void fetch('/api/server/features', { cache: 'no-store' })
        .then(async (r) => {
          if (!r.ok) throw new Error();
          emailEnabled = (await r.json()).email === true;
        })
        .catch(() => {
          if (!home) error = true;
        });
    }
    if (account && route !== '/account/devices' && route !== '/account/billing')
      void api('entitlements')
        .then((data) => (rights = data))
        .catch(() => (error = true));
  });
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement));
    if (busy) return;
    issue = '';
    if (verify && fields.password !== fields.confirm) {
      issue = 'match';
      return;
    }
    if (verify && new TextEncoder().encode(String(fields.password)).length > 72) {
      issue = 'length';
      return;
    }
    busy = true;
    error = false;
    try {
      await api(
        verify ? 'verify' : 'email',
        verify
          ? { ...fields, token }
          : route === '/register'
            ? { ...fields, purpose: 'register', accepted: true }
            : { ...fields, purpose: 'reset' },
      );
      sent = true;
    } catch (e) {
      issue = e instanceof Error && e.message === '429' ? 'rate' : verify ? 'token' : 'fail';
    } finally {
      busy = false;
    }
  }
</script>

<div class="orbit" class:landing={home} class:inside={!home} class:dashboard={account} lang={bn ? 'bn' : 'en'}>
  <header>
    <a class="brand" href="/">
      <img src="/orbit.svg" alt="" width="32" height="32" />{catalog?.config.name ?? 'Orbit Photos'}
    </a>
    {#if home}<nav>
        <a href="#features">{t('How it works', 'যেভাবে কাজ করে')}</a><a href="#plans">{t('Pricing', 'মূল্য')}</a><a
          href="#faq"
        >
          {t('FAQ', 'প্রশ্নোত্তর')}
        </a><a href="#android">{t('Android', 'অ্যান্ড্রয়েড')}</a>
      </nav>{:else}<a class="price-link" href="/pricing">{t('Pricing', 'মূল্য')}</a>{/if}{#if authManager.authenticated}
      <a href="/account">{t('Account', 'অ্যাকাউন্ট')}</a>
    {:else if catalog && !catalog.registrationOpen}
      <a href="/setup">{t('Setup', 'সেটআপ')}</a>
    {:else}
      <a href="/auth/login">{t('Sign in', 'লগইন')}</a>
    {/if}
    <button
      type="button"
      onclick={() => {
        bn = !bn;
        localStorage.setItem('orbit-language', bn ? 'bn' : 'en');
      }}
    >
      {bn ? 'English' : 'বাংলা'}
    </button>
  </header>
  <main>
    {#if error}<p role="alert">
        {t(
          'Request failed. Check your connection or sign in and try again.',
          'অনুরোধ ব্যর্থ হয়েছে। সংযোগ পরীক্ষা করুন অথবা লগইন করে আবার চেষ্টা করুন।',
        )}
      </p>{/if}
    {#if account}<OrbitAccount {route} {rights} {bn} zone={catalog?.config.timezone ?? 'Asia/Dhaka'} {children} />{/if}
    {#if home}
      <OrbitHero
        {bn}
        signedIn={authManager.authenticated}
        canRegister={!!catalog?.registrationOpen && emailEnabled === true}
      />
    {/if}
    {#if home || route === '/pricing' || route === '/account/subscription'}
      <section id="plans">
        <h2>{t('Storage plans', 'স্টোরেজ প্ল্যান')}</h2>
        <label>
          {t('Billing period', 'বিলের মেয়াদ')}
          <select bind:value={months}>
            <option value={1}>{t('Monthly', 'মাসিক')}</option><option value={3}>
              {t('Quarterly', 'ত্রৈমাসিক')}
            </option><option value={12}>{t('Yearly', 'বার্ষিক')}</option>
          </select>
        </label>
        <div class="plans">
          {#each catalog?.plans.filter((p) => p.months === months) ?? [] as p (p.code)}
            <article class:current={rights?.plan.code === p.code}>
              <strong>{p.name}</strong>
              {#if rights?.plan.code === p.code}<small>{t('Current plan', 'বর্তমান প্ল্যান')}</small>{/if}
              <h3>{gb(p.capacity)}</h3>
              <p>{price(p)}</p>
              {p.upload ? t('Cloud backup', 'ক্লাউড ব্যাকআপ') : t('On device only', 'শুধু ডিভাইসে')}
              {#if p.upload && catalog?.gateways.length}
                {#if route === '/account/subscription'}
                  <button
                    type="button"
                    onclick={() => {
                      code = p.code;
                      document.getElementById('checkout')?.scrollIntoView();
                    }}
                  >
                    {rights?.plan.code === p.code ? t('Renew', 'নবায়ন') : t('Select', 'বেছে নিন')}
                  </button>
                {:else}<a href="/account/subscription">{t('Manage plan', 'প্ল্যান দেখুন')}</a>{/if}
              {/if}
            </article>
          {/each}
        </div>
        {#if catalog?.gateways.length}
          {#if route === '/account/subscription'}
            <form id="checkout" onsubmit={checkout}>
              <label>
                {t('Plan', 'প্ল্যান')}
                <select required bind:value={code}>
                  <option value="">—</option>
                  {#each catalog.plans.filter((p) => p.months === months && p.capacity > 0) as p (p.code)}<option
                      value={p.code}
                    >
                      {p.name} · {price(p)}
                    </option>{/each}
                </select>
              </label>
              <label>
                {t('Pay with', 'পেমেন্ট পদ্ধতি')}
                <select required bind:value={provider}>
                  <option value="">—</option>
                  {#each catalog.gateways as gateway (gateway.provider)}<option value={gateway.provider}>
                      {names[gateway.provider]}
                      {gateway.mode === 'sandbox' ? '(Test)' : ''}
                    </option>{/each}
                </select>
              </label>
              <label>
                {t('Phone', 'ফোন')}<input
                  name="phone"
                  autocomplete="tel"
                  pattern="01[3-9][0-9]{8}"
                  placeholder="01XXXXXXXXX"
                  required
                />
              </label>
              {#if provider && provider !== 'bkash'}
                <label>{t('Billing address', 'বিলিং ঠিকানা')}<input name="address" required /></label>
                <label>{t('City', 'শহর')}<input name="city" required /></label>
                <label>{t('Postcode', 'পোস্টকোড')}<input name="postcode" required /></label>
              {/if}
              <p>
                {t(
                  'Changing plans replaces the remaining term immediately. Renewing the same plan extends it.',
                  'প্ল্যান পরিবর্তন করলে আগের মেয়াদ বাতিল হবে। একই প্ল্যান নবায়নে মেয়াদ বাড়বে।',
                )}
              </p>
              {#each catalog.plans.filter((p) => p.code === code && p.months === months) as selected (selected.code)}
                <strong>{t('Total', 'মোট')} · {price(selected)}</strong>
              {/each}
              <Button type="submit" disabled={busy}>{t('Continue to payment', 'পেমেন্ট করুন')}</Button>
            </form>
          {:else}<a href="/account/subscription">{t('Choose a plan', 'প্ল্যান বেছে নিন')}</a>{/if}
        {:else}
          <p>
            {t(
              'Cloud storage uses decimal GB. Online checkout is not yet available.',
              'ক্লাউড স্টোরেজ দশমিক জিবিতে গণনা করা হয়। অনলাইন পেমেন্ট এখনো চালু হয়নি।',
            )}
          </p>{/if}
      </section>
    {/if}
    {#if home}
      <section id="faq">
        <h2>{t('Common questions', 'সাধারণ প্রশ্ন')}</h2>
        <details>
          <summary>{t('Does media access start backup?', 'অনুমতি দিলেই কি ব্যাকআপ শুরু হয়?')}</summary>{t(
            'No. Media permission lets the gallery display local photos and videos. Backup requires a paid plan and your consent.',
            'না। অনুমতি দিলে স্থানীয় ছবি ও ভিডিও দেখা যায়। ব্যাকআপের জন্য পেইড প্ল্যান এবং আপনার সম্মতি দরকার।',
          )}
        </details>
        <details>
          <summary>{t('What happens when a plan expires?', 'মেয়াদ শেষ হলে কী হয়?')}</summary>{t(
            'New uploads stop. Your phone keeps its originals.',
            'নতুন আপলোড বন্ধ হয়। মূল ফাইল ফোনেই থাকে।',
          )}
        </details>
      </section>
    {/if}
    {#if home || route === '/download'}
      <section id="android">
        <h2>{t('Get the Android app', 'অ্যান্ড্রয়েড অ্যাপ নিন')}</h2>
        {#if catalog?.config.apk}<a href={catalog.config.apk}>{t('Download APK', 'এপিকে ডাউনলোড')}</a>{:else}{t(
            'The Android app is in private testing. Public downloads are not available yet.',
            'অ্যান্ড্রয়েড অ্যাপটি পরীক্ষাধীন। সবার জন্য ডাউনলোড এখনও চালু হয়নি।',
          )}{/if}
      </section>
    {:else if verify || route === '/register' || route === '/forgot-password'}
      <section class="access">
        <h1>
          {verify
            ? t('Set your password', 'পাসওয়ার্ড নির্ধারণ করুন')
            : route === '/register'
              ? t('Create your account', 'অ্যাকাউন্ট খুলুন')
              : t('Recover your account', 'অ্যাকাউন্ট পুনরুদ্ধার করুন')}
        </h1>
        {#if issue}<p role="alert">
            {issue === 'match'
              ? t('Passwords do not match.', 'পাসওয়ার্ড দুটি মিলছে না।')
              : issue === 'length'
                ? t('Use a password of at most 72 bytes.', 'পাসওয়ার্ড সর্বোচ্চ ৭২ বাইটের হতে হবে।')
                : issue === 'rate'
                  ? t('Too many requests. Try again later.', 'অনেকবার চেষ্টা হয়েছে। পরে আবার চেষ্টা করুন।')
                  : issue === 'token'
                    ? t(
                        'This link may have expired or been used. Request a new link.',
                        'লিংকটি ব্যবহৃত বা মেয়াদোত্তীর্ণ হতে পারে। নতুন লিংক নিন।',
                      )
                    : t('Unable to send an email. Please try again later.', 'ইমেইল পাঠানো যায়নি। পরে আবার চেষ্টা করুন।')}
          </p>{/if}
        {#if sent}<p role="status">
            {verify
              ? t('Password saved. You can sign in now.', 'পাসওয়ার্ড সংরক্ষিত হয়েছে। এখন লগইন করুন।')
              : t(
                  'If eligible, check your email for a link. It expires in 30 minutes.',
                  'যোগ্য হলে ইমেইলে লিঙ্ক পাবেন। মেয়াদ ৩০ মিনিট।',
                )}
          </p>
          {#if !verify}<button type="button" onclick={() => (sent = false)}>
              {t('Request another email', 'আবার ইমেইল পাঠান')}
            </button>{/if}
        {:else if verify && !/^[a-f0-9]{64}$/.test(token)}
          <p>{t('Open the complete link from your email.', 'ইমেইলে পাওয়া সম্পূর্ণ লিংকটি খুলুন।')}</p>
        {:else if catalog?.registrationOpen && !verify && emailEnabled === false}
          <p role="status">
            {route === '/register'
              ? t(
                  'Registration is paused while email verification is unavailable.',
                  'ইমেইল যাচাই বন্ধ থাকায় আপাতত নতুন অ্যাকাউন্ট খোলা যাচ্ছে না।',
                )
              : t('Password reset emails are temporarily unavailable.', 'পাসওয়ার্ড রিসেট ইমেইল আপাতত বন্ধ আছে।')}
          </p>
          <a href="/contact">{t('Contact support', 'সহায়তা নিন')}</a>
        {:else if catalog?.registrationOpen && (verify || emailEnabled)}
          {#if !verify}<p>
              {route === '/register'
                ? t(
                    'Verify your email first, then choose a password. The free plan includes the local Android gallery and no cloud storage.',
                    'আগে ইমেইল যাচাই করে তারপর পাসওয়ার্ড দিন। ফ্রি প্ল্যানে অ্যান্ড্রয়েড গ্যালারি ব্যবহার করা যায়, ক্লাউড স্টোরেজ নেই।',
                  )
                : t('Enter your account email to request a reset link.', 'রিসেট লিংক পেতে অ্যাকাউন্টের ইমেইল দিন।')}
            </p>{/if}
          <form onsubmit={submit}>
            {#if verify}
              <label>
                {t('New password (12 or more characters)', 'নতুন পাসওয়ার্ড (কমপক্ষে ১২ অক্ষর)')}<input
                  name="password"
                  type="password"
                  autocomplete="new-password"
                  required
                  minlength="12"
                  maxlength="72"
                />
              </label>
              <label>
                {t('Confirm password', 'পাসওয়ার্ড নিশ্চিত করুন')}<input
                  name="confirm"
                  type="password"
                  autocomplete="new-password"
                  required
                />
              </label>
            {:else}
              {#if route === '/register'}<label>
                  {t('Full name', 'পুরো নাম')}<input name="name" autocomplete="name" maxlength="100" required />
                </label>{/if}
              <label>{t('Email', 'ইমেইল')}<input name="email" type="email" autocomplete="email" required /></label>
              {#if route === '/register'}<label>
                  <input required type="checkbox" />
                  {t('I accept the', 'আমি সম্মত')} <a href="/terms">{t('terms', 'শর্তাবলি')}</a>
                  {t('and', 'এবং')} <a href="/privacy">{t('privacy policy', 'গোপনীয়তা নীতি')}</a>
                </label>{/if}
            {/if}
            <Button type="submit" disabled={busy}>
              {verify ? t('Save password', 'সংরক্ষণ করুন') : t('Send email', 'ইমেইল পাঠান')}
            </Button>
          </form>
        {:else if catalog && !catalog.registrationOpen}<p>
            {t('Account setup is unavailable.', 'অ্যাকাউন্ট খোলা যাচ্ছে না।')}
          </p>{/if}
        {#if verify && !sent}<a href={route === '/verify-email' ? '/register' : '/forgot-password'}>
            {t('Request a new link', 'নতুন লিংক নিন')}
          </a>{/if}
        <a class="signin" href="/auth/login">{t('Sign in', 'লগইন')}</a>
      </section>
    {:else if route === '/source'}
      <section>
        <h1>{t('Source code', 'সোর্স কোড')}</h1>
        <p>{catalog?.config.name} · {catalog?.config.company} · GNU AGPLv3</p>
        <p>
          Based on <a href="https://github.com/open-noodle/gallery">Noodle Gallery</a> and
          <a href="https://github.com/immich-app/immich">Immich</a>.
        </p>
        {#if catalog}<a href={catalog.config.source}>
            {t('View corresponding source and build files', 'সোর্স কোড ও বিল্ড ফাইল দেখুন')}
          </a>{/if}
      </section>
    {:else if route === '/contact'}<h1>{t('Support', 'সহায়তা')}</h1>
      <p>
        {t(
          'For help with access, payments or storage, describe what happened and include your payment reference if relevant. Never share a password or verification code.',
          'অ্যাকাউন্ট, পেমেন্ট বা স্টোরেজের সমস্যা বিস্তারিত লিখুন। প্রয়োজনে পেমেন্ট রেফারেন্স দিন। পাসওয়ার্ড বা যাচাইকরণ কোড দেবেন না।',
        )}
      </p>
      {#if catalog?.config.support.endsWith('@example.com')}<p>
          {t(
            'During private testing, contact the person who invited you.',
            'পরীক্ষামূলক সময়ে যিনি আপনাকে আমন্ত্রণ জানিয়েছেন তাঁর সঙ্গে যোগাযোগ করুন।',
          )}
        </p>{/if}
    {:else if route === '/privacy'}<h1>{t('Privacy', 'গোপনীয়তা')}</h1>
      <p>
        {t(
          'We use your email for sign-in and recovery. Backup sends selected media and associated metadata to cloud storage. Review album choices before enabling it.',
          'লগইন ও পুনরুদ্ধারের জন্য ইমেইল ব্যবহার করা হয়। ব্যাকআপ চালু করলে নির্বাচিত ফাইল ও সংশ্লিষ্ট তথ্য ক্লাউডে যায়।',
        )}
      </p>
    {:else if route === '/terms'}<h1>{t('Terms', 'শর্তাবলি')}</h1>
      <p>
        {t(
          'Only upload media you have permission to store. Keep a separate copy of important files. Cloud uploads require an active plan and available space.',
          'শুধু অনুমোদিত ফাইল আপলোড করুন। গুরুত্বপূর্ণ ফাইলের আলাদা কপি রাখুন। আপলোডের জন্য সক্রিয় প্ল্যান ও খালি জায়গা প্রয়োজন।',
        )}
      </p>
    {:else if route === '/refund'}<h1>{t('Refunds', 'ফেরত')}</h1>
      <p>
        {t(
          'Contact support about a payment using its reference. Never send card numbers or passwords.',
          'পেমেন্টের রেফারেন্সসহ যোগাযোগ করুন। কার্ড নম্বর বা পাসওয়ার্ড পাঠাবেন না।',
        )}
      </p>{/if}
    {#if catalog && !home && !catalog.config.support.endsWith('@example.com')}<a
        href={'mailto:' + catalog.config.support}
      >
        {catalog.config.support}
      </a>{/if}
  </main>
  <footer>
    {catalog?.config.company}<a href="/privacy">{t('Privacy', 'গোপনীয়তা')}</a><a href="/terms">
      {t('Terms', 'শর্তাবলি')}
    </a><a href="/refund">{t('Refunds', 'ফেরত')}</a><a href="/source">{t('Source', 'সোর্স')}</a><a href="/contact">
      {t('Contact', 'যোগাযোগ')}
    </a>
  </footer>
</div>

<style>
  .orbit {
    --ink: #191d22;
    --muted: #46515c;
    --secondary: #66717c;
    --accent: #155fc6;
    --on-accent: white;
    --line: #e0e4e8;
    --wash: #f1f5fa;
    background: #fcfcfc;
    color: var(--ink);
    min-height: 100dvh;
    line-height: 1.65;
    padding: 0 4.6vw;
  }
  :global(.dark) .orbit {
    background: #101527;
    --ink: #f5f6fa;
    --secondary: #a6b1bf;
    --on-accent: #101527;
    --line: #374250;
    --muted: #c7cfdb;
    --accent: #a5bcff;
    --wash: #1e2845;
    color-scheme: dark;
  }
  main,
  header,
  footer {
    max-width: 1100px;
    margin: auto;
  }
  header,
  footer,
  .brand {
    display: flex;
    align-items: center;
    gap: 1.25rem;
    flex-wrap: wrap;
    padding: 1.4rem 0;
  }
  .brand {
    font-size: 1.2rem;
    font-weight: 700;
    margin-right: auto;
    gap: 0.6rem;
    padding: 0;
  }
  @media (max-width: 560px) {
    header {
      gap: 0.85rem;
      font-size: 0.95rem;
    }
    header .brand {
      width: 100%;
      padding: 0;
    }
    main,
    section {
      padding-block: 1rem;
    }
  }
  a,
  button,
  summary {
    color: var(--accent);
    cursor: pointer;
    font-weight: 600;
  }
  a:hover {
    text-decoration: underline;
  }
  section,
  main,
  footer {
    padding-block: 2rem;
  }
  .plans {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 390px), 1fr));
    gap: 2rem;
    align-items: center;
  }
  h1,
  h2,
  h3 {
    font-weight: 700;
    line-height: 1.13;
    letter-spacing: -0.025em;
    margin-bottom: 1.2rem;
    text-wrap: balance;
  }
  h1 {
    font-size: clamp(2.3rem, 5vw, 4.7rem);
  }
  h2 {
    font-size: 2rem;
  }
  h3 {
    font-size: 1.7rem;
    margin-top: 1rem;
  }
  p {
    margin: 1rem 0 1.5rem;
    max-width: 60ch;
  }
  article {
    background: var(--wash);
    padding: 2rem;
    border-radius: 0.85rem;
  }
  details {
    padding-top: 1rem;
  }
  .plans {
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 210px), 1fr));
    gap: 1rem;
    margin-top: 1rem;
  }
  form {
    display: grid;
    max-width: 28rem;
    gap: 1.2rem;
  }
  input:not([type='checkbox']),
  select {
    border: 1px solid currentColor;
    border-radius: 0.6rem;
    padding: 0.65rem;
    background: var(--wash);
  }
  input:not([type='checkbox']) {
    display: block;
    width: 100%;
  }

  .landing :is(main, header, footer) {
    max-width: 1280px;
  }
  .landing main {
    padding: 0;
  }
  .orbit header {
    border-bottom: 1px solid var(--line);
    gap: 1.3rem;
    padding-block: 1rem;
  }
  .orbit .brand {
    color: var(--ink);
    font-size: 1.2rem;
    letter-spacing: -0.035em;
    width: auto;
  }
  .orbit header > a:not(.brand) {
    background: var(--accent);
    color: var(--on-accent);
    border-radius: 30px;
    padding: 0.55rem 1.25rem;
    order: 2;
  }
  :global(.dark) .orbit header > a:not(.brand) {
    color: #101527;
  }
  nav {
    display: flex;
    gap: 2rem;
    margin-right: 1rem;
  }
  nav a,
  .orbit header button {
    color: var(--muted);
    font-weight: 500;
  }

  .orbit header > a.price-link:not(.brand) {
    background: transparent;
    color: var(--muted);
    order: 0;
    padding: 0;
  }
  .orbit header button {
    border: 1px solid var(--line);
    padding: 0.18rem 0.6rem;
    border-radius: 6px;
    font-size: 0.9rem;
  }
  @media (max-width: 540px) {
    .orbit header > a.price-link:not(.brand) {
      display: none;
    }
  }
  .orbit header button:hover,
  nav a:hover {
    color: var(--accent);
  }
  .landing section {
    padding-block: 4rem;
  }
  .orbit #plans {
    text-align: center;
  }
  .orbit #plans select {
    border: 1px solid var(--line);
    margin-left: 0.6rem;
  }
  .orbit .plans {
    margin: 2rem 0 1rem;
    text-align: left;
  }
  .orbit article {
    border: 1px solid var(--line);
    background: transparent;
    color: var(--muted);
  }
  .orbit article strong {
    color: var(--accent);
  }
  .orbit article h3 {
    font-size: 2rem;
    color: var(--ink);
    margin-bottom: 0;
  }
  .orbit article p {
    color: var(--ink);
    font-weight: 600;
    margin: 0.5rem 0 1rem;
  }
  .orbit #plans > p {
    margin: 1rem auto;
    color: var(--muted);
  }
  #faq {
    border-top: 1px solid var(--line);
    display: grid;
    grid-template-columns: 1fr 1.6fr;
  }
  #faq h2 {
    grid-row: span 2;
  }
  details {
    border-bottom: 1px solid var(--line);
    padding: 1rem 0;
    color: var(--muted);
  }
  summary {
    font-size: 1.08rem;
    color: var(--ink);
  }
  details[open] summary {
    margin-bottom: 0.65rem;
  }
  .landing #android {
    border-radius: 0.85rem;
    text-align: center;
    background: var(--wash);
    padding: 3rem 1rem;
  }
  .orbit footer {
    font-size: 0.92rem;
  }
  @media (max-width: 970px) {
    nav {
      display: none;
    }
    .orbit .plans {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  @media (max-width: 650px) {
    .orbit header {
      gap: 0.7rem;
      padding: 1rem 0;
      font-size: 0.87rem;
    }
    .orbit .brand {
      gap: 0.4rem;
      font-size: 1.05rem;
    }
    .orbit header > a:not(.brand) {
      padding: 0.5rem 0.8rem;
    }
    .landing section {
      padding-block: 2.5rem;
    }
    .orbit article {
      padding: 1rem;
      border-radius: 1rem;
      font-size: 0.9rem;
    }
    .orbit article h3 {
      font-size: 1.5rem;
    }
    #faq {
      display: block;
    }
  }

  :global(.dark) .orbit {
    --ink: #f5f6fa;
    --secondary: #a6b1bf;
    --on-accent: #101527;
    --line: #374250;
    --muted: #c7cfdb;
    --accent: #a5bcff;
    --wash: #1e2845;
  }
  .inside main {
    min-height: 68dvh;
    padding: clamp(1.5rem, 4vw, 3rem) 0;
  }
  .dashboard main {
    max-width: 1000px;
  }
  .inside header,
  .inside footer {
    border-color: var(--line);
  }
  .inside footer {
    border-top: 1px solid var(--line);
  }
  .inside h1 {
    font-size: clamp(2rem, 4vw, 3rem);
  }
  .inside main > p {
    font-size: 1.1rem;
    line-height: 1.85;
  }
  .orbit .current {
    border: 2px solid var(--accent);
    background: var(--wash);
  }
  article small {
    display: block;
    font-weight: 600;
    margin-top: 0.3rem;
    color: var(--accent);
  }
  article :is(button, a) {
    margin-top: 1rem;
    display: block;
  }
  .access,
  #checkout {
    max-width: 32rem;
    margin: 1.5rem auto;
    border: 1px solid var(--line);
    padding: clamp(1.25rem, 4vw, 2.25rem);
    border-radius: 0.85rem;
  }
  .access h1 {
    font-size: 2rem;
  }
  .access .signin {
    display: block;
    margin-top: 1.5rem;
    text-align: center;
  }
  .access form {
    margin-bottom: 1.4rem;
  }
  .inside label {
    font-weight: 550;
  }
  .inside input:not([type='checkbox']),
  #checkout select {
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
    margin-top: 0.4rem;
    padding: 0.8rem;
  }
  .orbit #checkout select {
    display: block;
    width: 100%;
    margin-left: 0;
  }
  .inside [role='alert'] {
    border-left: 3px solid currentColor;
    padding: 0.9rem;
    background: var(--wash);
  }
  @media (max-width: 650px) {
    .inside header > a:not(.brand) {
      font-size: 0.85rem;
      padding: 0.45rem 0.62rem;
    }
    .inside header {
      gap: 0.45rem;
    }
    .inside header .brand {
      margin-right: auto;
    }
    .orbit .plans {
      gap: 0.6rem;
    }
  }
  @media (max-width: 365px) {
    .orbit header {
      gap: 0.375rem;
    }
    .orbit header button {
      padding-inline: 0.35rem;
      font-size: 0.8rem;
    }
    .orbit header > a:not(.brand) {
      padding-inline: 0.55rem;
    }
    .orbit .brand {
      font-size: 0.95rem;
    }
    .brand img {
      width: 26px;
      height: 26px;
    }
  }
</style>
