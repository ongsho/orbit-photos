<script lang="ts">
  import { authManager } from '#lib/managers/auth-manager.svelte.ts';
  import { Route } from '#lib/route.ts';
  import {
    mdiAccountOutline,
    mdiArrowRight,
    mdiCloudOutline,
    mdiCreditCardOutline,
    mdiDevices,
    mdiImageMultipleOutline,
    mdiLogout,
    mdiReceiptTextOutline,
  } from '@mdi/js';
  import { onMount, type Snippet } from 'svelte';
  import { meter, money, type Receipt, type Rights } from './orbit-plan.ts';

  let {
    rights,
    bn,
    zone,
    route,
    children,
  }: { rights?: Rights; bn: boolean; zone: string; route: string; children?: Snippet } = $props();
  const t = (en: string, bd: string) => (bn ? bd : en);
  const tabs = $derived([
    ['/account', t('Overview', 'সারসংক্ষেপ'), mdiAccountOutline],
    ['/account/storage', t('Storage', 'স্টোরেজ'), mdiCloudOutline],
    ['/account/subscription', t('Subscription', 'সাবস্ক্রিপশন'), mdiCreditCardOutline],
    ['/account/billing', t('Billing', 'পেমেন্ট'), mdiReceiptTextOutline],
    ['/account/devices', t('Devices', 'ডিভাইস'), mdiDevices],
  ]);
  const user = $derived(authManager.user);
  const date = (value: string) =>
    new Intl.DateTimeFormat(bn ? 'bn-BD' : 'en-GB', { dateStyle: 'medium', timeZone: zone }).format(new Date(value));
  const size = (bytes: number) => {
    const unit = bytes === 0 || bytes >= 1e9 ? 1e9 : bytes >= 1e6 ? 1e6 : bytes >= 1000 ? 1000 : 1;
    return (
      new Intl.NumberFormat(bn ? 'bn-BD' : 'en', { maximumFractionDigits: 3 }).format(bytes / unit) +
      ' ' +
      (unit === 1e9 ? 'GB' : unit === 1e6 ? 'MB' : unit === 1000 ? 'KB' : 'B')
    );
  };
  let receipts = $state<Receipt[]>(),
    failed = $state(false);
  async function loadReceipts() {
    failed = false;
    try {
      const r = await fetch('/api/orbit/receipts', { cache: 'no-store' });
      if (!r.ok) throw new Error();
      receipts = await r.json();
    } catch {
      failed = true;
    }
  }
  onMount(() => {
    if (route === '/account/billing') void loadReceipts();
  });
</script>

{#snippet icon(path: string)}
  <svg width="21" height="21" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d={path} /></svg>
{/snippet}
<nav aria-label={t('Your account', 'আপনার অ্যাকাউন্ট')}>
  {#each tabs as tab (tab[0])}
    <a href={tab[0]} aria-current={route === tab[0] ? 'page' : undefined}>{@render icon(tab[2])}{tab[1]}</a>
  {/each}
</nav>
<div class="heading">
  <h1>{route === '/account' ? t('Your account', 'আপনার অ্যাকাউন্ট') : tabs.find((item) => item[0] === route)?.[1]}</h1>
  <a href="/photos">{@render icon(mdiImageMultipleOutline)}{t('My photos', 'আমার ছবি')}</a>
</div>
{#if route === '/account'}
  <div class="identity">
    <span class="avatar">{(user.name || user.email).slice(0, 1).toUpperCase()}</span>
    <div>
      <strong>{user.name || user.email}</strong>
      <p>{user.email}</p>
    </div>
    <a href={Route.userSettings()}>{t('Edit profile', 'প্রোফাইল সম্পাদনা')}</a>
  </div>
{/if}
{#if rights && ['/account', '/account/storage', '/account/subscription'].includes(route)}
  {@const { storage, plan, subscription, features } = rights}
  {@const bar = meter(storage)}
  <section class="card">
    <div class="line">
      <div>
        <p>{t('Current plan', 'বর্তমান প্ল্যান')}</p>
        <h2>{plan.name}</h2>
      </div>
      <div class="status">
        {subscription.status === 'active'
          ? t('Active', 'সক্রিয়')
          : subscription.status === 'inactive'
            ? t('Previous plan ended', 'আগের প্ল্যান শেষ')
            : t('On device only', 'শুধু ডিভাইসে')}
      </div>
    </div>
    {#if subscription.expiresAt}
      <p>
        {subscription.status === 'active' ? t('Expires', 'মেয়াদ শেষ হবে') : t('Previous expiry', 'আগের মেয়াদ')}
        {date(subscription.expiresAt)}
      </p>
    {/if}
    <div class="line usage">
      <strong>{t('Cloud storage', 'ক্লাউড স্টোরেজ')}</strong><span>
        {size(storage.usedBytes)} / {size(storage.limitBytes)}
      </span>
    </div>
    <div class="track" aria-hidden="true">
      <div style:width={bar.used + '%'}></div>
      <div style:width={bar.pending + '%'}></div>
    </div>
    {#if route === '/account/storage' || storage.reservedBytes > 0}
      <div class="stats">
        {#each [[t('Used', 'ব্যবহৃত'), storage.usedBytes], [t('Pending', 'অপেক্ষাধীন'), storage.reservedBytes], [t('Available', 'অবশিষ্ট'), storage.availableBytes]] as stat (stat[0])}
          <div>
            <p>{stat[0]}</p>
            <strong>{size(Number(stat[1]))}</strong>
          </div>
        {/each}
      </div>
    {/if}
    <p>
      {#if !features.cloudSync}{t(
          'Local photos stay on your phone. A paid plan is required for new cloud backups.',
          'স্থানীয় ছবি ফোনেই থাকে। নতুন ক্লাউড ব্যাকআপের জন্য পেইড প্ল্যান দরকার।',
        )}
      {:else if !features.cloudUpload}{t(
          'No space is available for new uploads. Check pending uploads or choose a larger plan.',
          'নতুন আপলোডের জায়গা নেই। অপেক্ষাধীন আপলোড দেখুন অথবা বড় প্ল্যান নিন।',
        )}
      {:else}{t(
          'Cloud uploads are available. Automatic backup starts only after you choose albums and turn it on.',
          'ক্লাউডে আপলোড করা যাবে। অ্যালবাম বেছে নিয়ে চালু করলেই স্বয়ংক্রিয় ব্যাকআপ শুরু হবে।',
        )}{/if}
    </p>
    {#if route !== '/account/subscription'}<a class="action" href="/account/subscription">
        {t('Manage plan', 'প্ল্যান দেখুন')}{@render icon(mdiArrowRight)}
      </a>{/if}
  </section>
{:else if route === '/account/billing'}
  <section class="card">
    <h2>{t('Payment history', 'পেমেন্টের ইতিহাস')}</h2>
    {#if failed}<p role="alert">{t('Payments could not be loaded.', 'পেমেন্ট দেখা যাচ্ছে না।')}</p>
      <button type="button" onclick={loadReceipts}>{t('Try again', 'আবার চেষ্টা করুন')}</button>
    {:else if receipts}
      {#each receipts as row (row.reference)}
        <article>
          <div class="line"><strong>{row.plan} · {date(row.paid_at)}</strong><strong>{money(row)}</strong></div>
          <p>{t('Reference', 'রেফারেন্স')} · {row.reference}</p>
          <p>{t('Paid through', 'মেয়াদ')} {date(row.valid_until)}</p>
        </article>
      {:else}<p>
          {t(
            'No verified payments yet. Your receipts will appear here after payment confirmation.',
            'এখনও কোনো পেমেন্ট নিশ্চিত হয়নি। নিশ্চিত হলে রসিদ এখানে দেখা যাবে।',
          )}
        </p>
        <a class="action" href="/account/subscription">{t('View plans', 'প্ল্যান দেখুন')}{@render icon(mdiArrowRight)}</a>
      {/each}
    {:else}<p role="status">{t('Loading…', 'লোড হচ্ছে…')}</p>{/if}
  </section>
{:else if route === '/account/devices'}
  <section class="card">
    <p>
      {t(
        'Review your signed-in devices. Sign out any device you no longer use.',
        'লগইন করা ডিভাইসগুলো দেখুন। ব্যবহার না করলে ডিভাইসটি থেকে লগআউট করুন।',
      )}
    </p>
    {@render children?.()}
  </section>
{/if}
{#if route === '/account'}
  <div class="line bottom">
    <a href={Route.logout()}>{@render icon(mdiLogout)}{t('Sign out', 'লগআউট')}</a>
    {#if user.isAdmin}<a href="/admin/orbit">
        {t('Manage subscriptions', 'সাবস্ক্রিপশন পরিচালনা')}{@render icon(mdiArrowRight)}
      </a>{/if}
  </div>
{/if}

<style>
  nav,
  .heading,
  .line,
  .identity,
  a,
  .stats {
    display: flex;
    align-items: center;
    gap: 0.85rem;
    flex-wrap: wrap;
  }
  nav {
    gap: 0.4rem;
    border-bottom: 1px solid var(--line);
    padding-bottom: 1rem;
  }
  a,
  button {
    color: var(--accent);
    font-weight: 600;
    cursor: pointer;
    gap: 0.45rem;
  }
  a:hover,
  button:hover {
    text-decoration: underline;
  }
  nav a {
    padding: 0.55rem 0.95rem;
    color: var(--muted);
    border-radius: 2rem;
    font-size: 0.95rem;
  }
  nav a[aria-current],
  nav a:hover {
    background: var(--wash);
    color: var(--accent);
    text-decoration: none;
  }
  .heading,
  .line {
    justify-content: space-between;
  }
  .heading {
    margin: 2.4rem 0 1.6rem;
  }
  h1,
  h2 {
    font-weight: 700;
    line-height: 1.2;
    letter-spacing: -0.025em;
  }
  h1 {
    font-size: clamp(1.8rem, 4vw, 3rem);
  }
  h2 {
    font-size: 1.65rem;
    margin: 0.25rem 0 0.75rem;
  }
  .identity,
  .card {
    padding: clamp(1.15rem, 3vw, 2rem);
    border-radius: 1.5rem;
    border: 1px solid var(--line);
    margin-bottom: 1.25rem;
    overflow-wrap: anywhere;
  }
  .identity a {
    margin-left: auto;
  }
  .avatar {
    background: var(--wash);
    color: var(--accent);
    display: grid;
    place-items: center;
    border-radius: 50%;
    width: 54px;
    height: 54px;
    font-size: 1.5rem;
    font-weight: 700;
  }
  p {
    color: var(--muted);
    max-width: 65ch;
  }
  .identity strong {
    font-size: 1.25rem;
  }
  .status {
    border-radius: 3rem;
    background: var(--wash);
    color: var(--accent);
    padding: 0.45rem 0.9rem;
    font-weight: 600;
  }
  .usage {
    margin-top: 1.7rem;
  }
  .track {
    display: flex;
    background: var(--line);
    border-radius: 1rem;
    overflow: hidden;
    height: 12px;
    margin: 0.7rem 0 1.4rem;
  }
  .track div:first-child {
    background: var(--accent);
  }
  .track div + div {
    background: #c68c26;
  }
  .stats {
    margin: 1rem 0 1.6rem;
    gap: 1rem;
  }
  .stats > div {
    flex: 1 1 110px;
  }
  .stats strong {
    font-size: 1.25rem;
  }
  .action {
    width: fit-content;
    background: #4137bc;
    color: white;
    border-radius: 2rem;
    padding: 0.78rem 1.25rem;
    margin-top: 1.5rem;
  }
  article {
    border-top: 1px solid var(--line);
    padding: 1rem 0;
  }
  .bottom {
    padding: 1rem 0;
  }
  @media (max-width: 600px) {
    nav a {
      padding: 0.5rem 0.65rem;
      font-size: 0.88rem;
    }
    .heading {
      margin: 1.5rem 0;
    }
    .identity a {
      margin-left: 0;
    }
    .usage {
      gap: 0.4rem;
    }
    .stats {
      gap: 0.75rem;
    }
  }
</style>
