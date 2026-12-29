<script lang="ts">
  import { authManager } from '#lib/managers/auth-manager.svelte.ts';
  import { Button } from '@immich/ui';
  import { onMount } from 'svelte';
  import { page } from '$app/state';
  import OrbitHero from './OrbitHero.svelte';

  type Plan = { code: string; name: string; months: number; capacity: number; amount: number; currency: string };
  type Catalog = {
    gateways: { provider: string; mode: string }[];
    config: { name: string; source: string; support: string; apk: string; company: string };
    registrationOpen: boolean;
    plans: Plan[];
  };
  type Rights = {
    plan: { name: string };
    subscription: { status: string; expiresAt: string | null };
    storage: { usedBytes: number; limitBytes: number; reservedBytes: number };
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
    token = '';
  const route = $derived(page.url.pathname);
  const home = $derived(route === '/');
  const account = $derived(route.startsWith('/account'));
  const verify = $derived(['/verify-email', '/reset-password'].includes(route));
  const t = (en: string, bd: string) => (bn ? bd : en);
  const gb = (bytes: number) =>
    new Intl.NumberFormat(bn ? 'bn-BD' : 'en', { maximumFractionDigits: 3 }).format(bytes / 1e9) + ' GB';
  const price = (p: Plan) => {
    const v = String(p.amount).padStart(3, '0');
    return p.currency + ' ' + v.slice(0, -2) + (v.endsWith('00') ? '' : '.' + v.slice(-2));
  };
  async function api(path: string, body?: object) {
    const response = await fetch('/api/orbit/' + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Request failed');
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
    if (account)
      void api('entitlements')
        .then((data) => (rights = data))
        .catch(() => (error = true));
  });
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement));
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
    } catch {
      error = true;
    } finally {
      busy = false;
    }
  }
</script>

<div class="orbit" class:landing={home} lang={bn ? 'bn' : 'en'}>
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
      </nav>{:else}<a href="/pricing">{t('Pricing', 'মূল্য')}</a>{/if}{#if authManager.authenticated}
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
    {#if home}
      <OrbitHero {bn} signedIn={authManager.authenticated} canRegister={!!catalog?.registrationOpen} />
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
            <article>
              <strong>{p.name}</strong>
              <h3>{gb(p.capacity)}</h3>
              <p>{price(p)}</p>
              {p.capacity ? t('Cloud backup', 'ক্লাউড ব্যাকআপ') : t('On device only', 'শুধু ডিভাইসে')}
            </article>
          {/each}
        </div>
        {#if catalog?.gateways.length}
          {#if route === '/account/subscription'}
            <form onsubmit={checkout}>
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
            'No signed release is available yet.',
            'স্বাক্ষরিত সংস্করণ এখনো প্রকাশিত হয়নি।',
          )}{/if}
      </section>
    {:else if verify || route === '/register' || route === '/forgot-password'}
      <section>
        <h1>
          {verify
            ? t('Set your password', 'পাসওয়ার্ড নির্ধারণ করুন')
            : route === '/register'
              ? t('Create your account', 'অ্যাকাউন্ট খুলুন')
              : t('Recover your account', 'অ্যাকাউন্ট পুনরুদ্ধার করুন')}
        </h1>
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
        {:else if catalog?.registrationOpen}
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
        {:else if catalog}<p>{t('Account setup is unavailable.', 'অ্যাকাউন্ট খোলা যাচ্ছে না।')}</p>{/if}
      </section>
    {:else if account}
      <section>
        <h1>{t('Your account', 'আপনার অ্যাকাউন্ট')}</h1>
        {#if rights}<h2>{rights.plan.name} · {rights.subscription.status}</h2>
          <p>
            {gb(rights.storage.usedBytes)} / {gb(rights.storage.limitBytes)} · {gb(rights.storage.reservedBytes)}
            {t('pending', 'অপেক্ষাধীন')}
          </p>
          {#if rights.subscription.expiresAt}<p>
              {t('Expires', 'মেয়াদ শেষ')}
              {new Date(rights.subscription.expiresAt).toLocaleDateString()}
            </p>{/if}{/if}
        <a href="/account/billing">{t('Payment history', 'পেমেন্ট ইতিহাস')}</a> ·
        <a href="/user-settings">{t('Profile and devices', 'প্রোফাইল ও ডিভাইস')}</a>
        · <a href="/account/subscription">{t('Subscription', 'সাবস্ক্রিপশন')}</a> ·
        <a href="/photos">{t('Photos', 'ছবি')}</a>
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
    {#if catalog && !home}<a href={'mailto:' + catalog.config.support}>{catalog.config.support}</a>{/if}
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
    --ink: #172448;
    --accent: #3736ae;
    --wash: #eff3ff;
    background: #fff;
    color: var(--ink);
    min-height: 100dvh;
    line-height: 1.65;
    padding: 0 6vw;
  }
  :global(.dark) .orbit {
    background: #101527;
    --ink: #edf0ff;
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
    border-radius: 1.5rem;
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

  .landing {
    --ink: #171936;
    --accent: #433ac7;
    --line: #dedfec;
    --muted: #545972;
    --wash: #efefff;
  }
  :global(.dark) .landing {
    --muted: #c1c7de;
    --line: #39415d;
  }
  .landing :is(main, header, footer) {
    max-width: 1200px;
  }
  .landing main {
    padding: 0;
  }
  .landing header {
    border-bottom: 1px solid var(--line);
    gap: 1.3rem;
  }
  .landing .brand {
    color: var(--ink);
    font-size: 1.35rem;
    letter-spacing: -0.035em;
    width: auto;
  }
  .landing header > a:not(.brand) {
    background: var(--ink);
    color: white;
    border-radius: 30px;
    padding: 0.55rem 1.25rem;
    order: 2;
  }
  :global(.dark) .landing header > a:not(.brand) {
    color: #101527;
  }
  nav {
    display: flex;
    gap: 2rem;
    margin-right: auto;
  }
  nav a,
  .landing header button {
    color: var(--muted);
    font-weight: 550;
  }
  .landing header button:hover,
  nav a:hover {
    color: var(--accent);
  }
  .landing section {
    padding-block: 4rem;
  }
  .landing #plans {
    text-align: center;
  }
  .landing #plans select {
    border: 1px solid var(--line);
    margin-left: 0.6rem;
  }
  .landing .plans {
    margin: 2rem 0 1rem;
    text-align: left;
  }
  .landing article {
    border: 1px solid var(--line);
    background: transparent;
    color: var(--muted);
  }
  .landing article strong {
    color: var(--accent);
  }
  .landing article h3 {
    font-size: 2rem;
    color: var(--ink);
    margin-bottom: 0;
  }
  .landing article p {
    color: var(--ink);
    font-weight: 600;
    margin: 0.5rem 0 1rem;
  }
  .landing #plans > p {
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
    border-radius: 1.5rem;
    text-align: center;
    background: var(--wash);
    padding: 3rem 1rem;
  }
  .landing footer {
    font-size: 0.92rem;
  }
  @media (max-width: 970px) {
    nav {
      display: none;
    }
    .landing .plans {
      grid-template-columns: repeat(2, 1fr);
    }
  }
  @media (max-width: 650px) {
    .landing header {
      gap: 0.7rem;
      padding: 1rem 0;
      font-size: 0.87rem;
    }
    .landing .brand {
      gap: 0.4rem;
      font-size: 1.05rem;
    }
    .landing header > a:not(.brand) {
      padding: 0.5rem 0.8rem;
    }
    .landing section {
      padding-block: 2.5rem;
    }
    .landing article {
      padding: 1rem;
      border-radius: 1rem;
      font-size: 0.9rem;
    }
    .landing article h3 {
      font-size: 1.5rem;
    }
    #faq {
      display: block;
    }
  }
</style>
