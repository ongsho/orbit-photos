<script lang="ts">
  import SettingAccordion from '#lib/components/shared-components/settings/SettingAccordion.svelte';
  import { accordionManager } from '#lib/managers/accordion-manager.svelte.ts';
  import { authManager } from '#lib/managers/auth-manager.svelte.ts';
  import { Route } from '#lib/route.ts';
  import { Button } from '@immich/ui';
  import {
    mdiAccountOutline,
    mdiCloudOutline,
    mdiCogOutline,
    mdiCreditCardOutline,
    mdiDevices,
    mdiImageMultipleOutline,
    mdiLogout,
    mdiReceiptTextOutline,
  } from '@mdi/js';
  import { onMount, type Snippet } from 'svelte';
  import { meter, priceLabel, type Receipt, type Rights } from './orbit-plan.ts';

  let {
    rights,
    bn,
    zone,
    route,
    children,
    profile,
    devices,
  }: {
    rights?: Rights;
    bn: boolean;
    zone: string;
    route: string;
    children: Snippet;
    profile?: Snippet;
    devices?: Snippet;
  } = $props();
  const t = (en: string, bd: string) => (bn ? bd : en);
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
      if (!r.ok) throw new Error(`Request failed: ${r.status}`);
      receipts = await r.json();
    } catch {
      failed = true;
    }
  }

  let billingOpen = $state(false);
  let requested = $state(false);
  $effect(() => {
    if (billingOpen && !requested) {
      requested = true;
      void loadReceipts();
    }
  });
  onMount(() => {
    const section = route.split('/', 3)[2];
    if (['storage', 'subscription', 'billing', 'devices'].includes(section)) {
      accordionManager.open('orbit-' + section);
    }
  });
  const usage = $derived(
    rights
      ? size(rights.storage.usedBytes) + ' / ' + size(rights.storage.limitBytes)
      : t('View your storage usage', 'স্টোরেজের ব্যবহার দেখুন'),
  );
  const status = $derived(
    rights?.subscription.status === 'active'
      ? t('Active', 'সক্রিয়')
      : rights?.subscription.status === 'inactive'
        ? t('Previous plan ended', 'আগের প্ল্যান শেষ')
        : t('On device only', 'শুধু ডিভাইসে'),
  );
</script>

<SettingAccordion
  key="orbit-profile"
  icon={mdiAccountOutline}
  title={t('Profile', 'প্রোফাইল')}
  subtitle={user.name || t('Edit your profile', 'প্রোফাইল সম্পাদনা')}
>
  <li>{@render profile?.()}</li>
</SettingAccordion>

<SettingAccordion
  key="orbit-storage"
  icon={mdiCloudOutline}
  title={t('Cloud storage', 'ক্লাউড স্টোরেজ')}
  subtitle={usage}
>
  <li class="details">
    {#if rights}
      {const { storage, features } = rights}
      {const bar = meter(storage)}
      <div class="track" aria-hidden="true">
        <div style:width={bar.used + '%'}></div>
        <div style:width={bar.pending + '%'}></div>
      </div>
      <div class="stats">
        {#each [[t('Used', 'ব্যবহৃত'), storage.usedBytes], [t('Pending', 'অপেক্ষাধীন'), storage.reservedBytes], [t('Available', 'অবশিষ্ট'), storage.availableBytes]] as stat (stat[0])}
          <div>
            <p>{stat[0]}</p>
            <strong>{size(Number(stat[1]))}</strong>
          </div>
        {/each}
      </div>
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

      <Button href="/account/subscription" shape="round" size="small">{t('Manage plan', 'প্ল্যান দেখুন')}</Button>
    {/if}
  </li>
</SettingAccordion>

<SettingAccordion
  key="orbit-subscription"
  icon={mdiCreditCardOutline}
  title={t('Subscription', 'সাবস্ক্রিপশন')}
  subtitle={rights ? rights.plan.name + ' · ' + status : t('Compare storage plans', 'স্টোরেজ প্ল্যান তুলনা করুন')}
>
  <li class="details">
    {#if rights?.subscription.expiresAt}
      <p>
        {rights.subscription.status === 'active' ? t('Expires', 'মেয়াদ শেষ হবে') : t('Previous expiry', 'আগের মেয়াদ')}
        {date(rights.subscription.expiresAt)}
      </p>
    {/if}
    <div class="orbit-ui options" lang={bn ? 'bn' : 'en'}>{@render children()}</div>
  </li>
</SettingAccordion>

<SettingAccordion
  key="orbit-billing"
  icon={mdiReceiptTextOutline}
  title={t('Billing', 'বিলিং')}
  subtitle={t('View payment history and receipts', 'পেমেন্টের ইতিহাস ও রসিদ দেখুন')}
  bind:isOpen={billingOpen}
>
  <li class="details">
    {#if failed}<p role="alert">{t('Payments could not be loaded.', 'পেমেন্ট দেখা যাচ্ছে না।')}</p>
      <Button shape="round" size="small" type="button" onclick={loadReceipts}>
        {t('Try again', 'আবার চেষ্টা করুন')}
      </Button>
    {:else if receipts}
      {#each receipts as row (row.reference)}
        <article>
          <div class="line">
            <strong>{row.plan} · {date(row.paid_at)}</strong><strong>
              {row.reference.startsWith('code:') ? t('Payment code', 'পেমেন্ট কোড') : priceLabel(row, bn)}
            </strong>
          </div>
          <p>{t('Reference', 'রেফারেন্স')} · {row.reference}</p>
          <p>{t('Paid through', 'মেয়াদ')} {date(row.valid_until)}</p>
        </article>
      {:else}<p>
          {t(
            'No verified payments yet. Your receipts will appear here after payment confirmation.',
            'এখনও কোনো পেমেন্ট নিশ্চিত হয়নি। নিশ্চিত হলে রসিদ এখানে দেখা যাবে।',
          )}
        </p>
        <Button shape="round" size="small" href="/account/subscription">{t('View plans', 'প্ল্যান দেখুন')}</Button>
      {/each}
    {:else}<p role="status">{t('Loading…', 'লোড হচ্ছে…')}</p>{/if}
  </li>
</SettingAccordion>

<SettingAccordion
  key="orbit-devices"
  icon={mdiDevices}
  title={t('Authorized devices', 'অনুমোদিত ডিভাইস')}
  subtitle={t('Manage your logged-in devices', 'লগইন করা ডিভাইসগুলো দেখুন')}
>
  <li>{@render devices?.()}</li>
</SettingAccordion>

<div class="my-4 flex flex-wrap gap-2">
  <Button href={Route.photos()} leadingIcon={mdiImageMultipleOutline} shape="round" size="small" variant="ghost">
    {t('Photos', 'ছবি')}
  </Button>
  <Button href={Route.userSettings()} leadingIcon={mdiCogOutline} shape="round" size="small" variant="ghost">
    {t('Settings', 'সেটিংস')}
  </Button>
  {#if user.isAdmin}
    <Button href={Route.orbitAdmin()} shape="round" size="small" variant="ghost">
      {t('Manage subscriptions', 'সাবস্ক্রিপশন পরিচালনা')}
    </Button>
  {/if}
  <Button href={Route.logout()} leadingIcon={mdiLogout} shape="round" size="small" variant="ghost">
    {t('Sign out', 'লগআউট')}
  </Button>
</div>

<style>
  .details {
    margin-block: 1rem 0.5rem;
    overflow-wrap: anywhere;
    font-size: 0.9375rem;
  }
  .details p {
    margin-bottom: 1rem;
    color: var(--immich-ui-muted);
  }
  .stats,
  .line {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem;
    justify-content: space-between;
  }
  .stats {
    margin-bottom: 1rem;
  }
  .stats p {
    margin-bottom: 0.25rem;
    font-size: 0.875rem;
  }
  .stats strong,
  .line strong {
    font-weight: 500;
  }
  .track {
    display: flex;
    height: 8px;
    border-radius: 999px;
    overflow: hidden;
    margin-bottom: 1rem;
    background: var(--immich-ui-gray);
  }
  .track div:first-child {
    background: var(--immich-ui-primary-500);
  }
  .track div + div {
    background: var(--immich-ui-primary-300);
  }
  .options {
    container: orbit / inline-size;
    --title: 1.125rem;
  }
  article + article {
    border-top: 1px solid var(--immich-ui-default-border);
    padding-top: 1rem;
  }
</style>
