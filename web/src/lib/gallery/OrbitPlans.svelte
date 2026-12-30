<script lang="ts">
  import { duration, prefersReducedMotion } from '#lib/gallery/motion/tokens.ts';
  import { fly } from 'svelte/transition';
  import { gigabytes, priceLabel, smallestFit, type Plan, type Rights } from './orbit-plan.ts';

  type Props = {
    bn: boolean;
    plans: Plan[];
    gateways: { provider: string; mode: string }[];
    ready: boolean;
    rights?: Rights;
    /** Bytes picked in the album sample on the home page. */
    need?: number;
    /** Only the signed-in subscription page can start a payment. */
    canPay?: boolean;
  };
  let { bn, plans, gateways, ready, rights, need = 0, canPay = false }: Props = $props();
  const t = (en: string, bd: string) => (bn ? bd : en);
  const uid = $props.id();

  let months = $state(1),
    provider = $state(''),
    code = $state(''),
    busy = $state(false),
    failed = $state(false);
  const names: Record<string, string> = { bkash: 'bKash', sslcommerz: 'SSLCommerz', eps: 'EPS' };
  const terms = $derived([
    [1, t('Monthly', 'মাসিক')],
    [3, t('3 months', '৩ মাস')],
    [12, t('Yearly', 'বার্ষিক')],
  ] as const);
  const shown = $derived(plans.filter((plan) => plan.months === months));
  const marked = $derived(rights?.plan.code ?? (need > 0 ? smallestFit(plans, need, months)?.code : undefined));
  const markedIndex = $derived(shown.findIndex((plan) => plan.code === marked));
  const selected = $derived(shown.find((plan) => plan.code === code));
  const period = $derived(
    months === 1 ? t('a month', 'প্রতি মাসে') : months === 3 ? t('for 3 months', '৩ মাসে') : t('a year', 'বছরে'),
  );
  const roll = (y: number) => ({ y, duration: prefersReducedMotion() ? 0 : duration.base });

  async function checkout(event: SubmitEvent) {
    event.preventDefault();
    busy = true;
    failed = false;
    try {
      const fields = Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement));
      const response = await fetch('/api/orbit/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ address: '', city: '', postcode: '', ...fields, provider, code, months }),
        cache: 'no-store',
      });
      if (!response.ok) {
        throw new Error(String(response.status));
      }
      const result = await response.json();
      location.assign(result.url);
    } catch {
      failed = true;
    } finally {
      busy = false;
    }
  }
</script>

<section id="plans">
  <div class="top">
    <h2>{t('Storage plans', 'স্টোরেজ প্ল্যান')}</h2>
    <fieldset style:--at={terms.findIndex(([value]) => value === months)}>
      <legend class="sr-only">{t('Billing period', 'বিলের মেয়াদ')}</legend>
      {#each terms as [value, label] (value)}
        <label>
          <input type="radio" name={'term-' + uid} {value} bind:group={months} />
          <span>{label}</span>
        </label>
      {/each}
    </fieldset>
  </div>

  {#if shown.length > 0}
    <div class="plans" style:--count={shown.length}>
      {#if markedIndex >= 0}<span class="marker" style:translate={markedIndex * 100 + '%'}></span>{/if}
      {#each shown as plan (plan.code)}
        <article class:marked={plan.code === marked}>
          <h3>
            {plan.name}
            {#if plan.code === marked}
              <small>{rights ? t('Current plan', 'বর্তমান প্ল্যান') : t('Fits your picks', 'আপনার বাছাই এতে ধরবে')}</small>
            {/if}
          </h3>
          <strong class="size">{gigabytes(plan.capacity, bn)}</strong>
          <p class="price">
            {#key plan.months}
              <span in:fly={roll(14)}>
                <b>{priceLabel(plan, bn)}</b>{#if plan.upload}&nbsp;{period}{/if}
              </span>
            {/key}
          </p>
          <p class="what">
            {plan.upload
              ? t('Cloud backup for the albums you choose.', 'আপনার বাছাই করা অ্যালবামের ক্লাউড ব্যাকআপ।')
              : t('The gallery on your phone. No cloud storage.', 'ফোনের গ্যালারি। ক্লাউড স্টোরেজ নেই।')}
          </p>
          {#if plan.upload && gateways.length > 0}
            {#if canPay}
              <button
                type="button"
                class="btn"
                onclick={() => {
                  code = plan.code;
                  document.querySelector('#checkout')?.scrollIntoView({ block: 'center' });
                }}
              >
                {rights?.plan.code === plan.code ? t('Renew', 'নবায়ন') : t('Select', 'বেছে নিন')}
              </button>
            {:else}
              <a class="btn" href="/account/subscription">{t('Choose', 'বেছে নিন')}</a>
            {/if}
          {/if}
        </article>
      {/each}
    </div>
    <p class="note">
      {t('1 GB is 1,000,000,000 bytes.', '১ GB মানে ১০০ কোটি বাইট।')}
      {#if gateways.length === 0}
        {t('Online payment is not open yet.', 'অনলাইন পেমেন্ট এখনো চালু হয়নি।')}
      {/if}
    </p>
  {:else if !ready}
    <p class="note" role="status">{t('Loading plans…', 'প্ল্যান লোড হচ্ছে…')}</p>
  {/if}

  {#if canPay && gateways.length > 0}
    <form id="checkout" onsubmit={checkout}>
      <h3>{t('Payment', 'পেমেন্ট')}</h3>
      {#if failed}
        <p class="notice" role="alert">
          {t(
            'The payment could not be started. Check your connection and try again.',
            'পেমেন্ট শুরু করা যায়নি। সংযোগ দেখে আবার চেষ্টা করুন।',
          )}
        </p>
      {/if}
      <label class="field">
        {t('Plan', 'প্ল্যান')}
        <select required bind:value={code}>
          <option value="">—</option>
          {#each shown.filter((plan) => plan.capacity > 0) as plan (plan.code)}
            <option value={plan.code}>{plan.name} · {priceLabel(plan, bn)}</option>
          {/each}
        </select>
      </label>
      <label class="field">
        {t('Pay with', 'পেমেন্ট পদ্ধতি')}
        <select required bind:value={provider}>
          <option value="">—</option>
          {#each gateways as gateway (gateway.provider)}
            <option value={gateway.provider}>
              {names[gateway.provider]}
              {gateway.mode === 'sandbox' ? '(Test)' : ''}
            </option>
          {/each}
        </select>
      </label>
      <label class="field">
        {t('Phone', 'ফোন')}
        <input name="phone" autocomplete="tel" pattern="01[3-9][0-9]{'{8}'}" placeholder="01XXXXXXXXX" required />
      </label>
      {#if provider && provider !== 'bkash'}
        <label class="field">{t('Billing address', 'বিলিং ঠিকানা')}<input name="address" required /></label>
        <label class="field">{t('City', 'শহর')}<input name="city" required /></label>
        <label class="field">{t('Postcode', 'পোস্টকোড')}<input name="postcode" required /></label>
      {/if}
      <p class="note">
        {t(
          'Changing plans replaces the remaining term immediately. Renewing the same plan extends it.',
          'প্ল্যান পরিবর্তন করলে আগের মেয়াদ বাতিল হবে। একই প্ল্যান নবায়নে মেয়াদ বাড়বে।',
        )}
      </p>
      {#if selected}<strong>{t('Total', 'মোট')} {priceLabel(selected, bn)}</strong>{/if}
      <button type="submit" class="btn solid" disabled={busy}>{t('Continue to payment', 'পেমেন্ট করুন')}</button>
    </form>
  {/if}
</section>

<style>
  .top {
    display: flex;
    flex-wrap: wrap;
    align-items: end;
    justify-content: space-between;
    gap: 1.2rem 2rem;
    margin-bottom: 1.5rem;
  }
  fieldset {
    position: relative;
    display: grid;
    grid-template-columns: repeat(3, minmax(6.4rem, 1fr));
    padding: 4px;
    border-radius: 999px;
    background: var(--wash);
  }
  fieldset::before {
    content: '';
    position: absolute;
    inset: 4px auto 4px 4px;
    width: calc((100% - 8px) / 3);
    border-radius: 999px;
    background: var(--accent);
    box-shadow: 0 1px 4px rgb(21 20 46 / 0.18);
    translate: calc(var(--at) * 100%) 0;
    transition: translate var(--spring-snappy-duration) var(--spring-snappy);
  }
  fieldset label {
    position: relative;
    cursor: pointer;
  }
  fieldset input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }
  fieldset span {
    display: block;
    padding: 0.5rem 0.4rem;
    font-size: 0.875rem;
    border-radius: 999px;
    color: var(--muted);
    font-weight: 560;
    text-align: center;
    transition: color var(--motion-base);
  }
  fieldset :checked + span {
    color: var(--on-accent);
  }
  fieldset :focus-visible + span {
    outline: 3px solid var(--accent);
  }

  .plans {
    position: relative;
    display: grid;
    grid-template-columns: repeat(var(--count), minmax(0, 1fr));
    border-top: 1px solid var(--line);
  }
  .marker {
    position: absolute;
    top: -2px;
    left: 0;
    width: calc(100% / var(--count));
    height: 3px;
    background: var(--accent);
    transition: translate var(--spring-gentle-duration) var(--ease-settle);
  }
  article {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 1.25rem;
    border-left: 1px solid var(--line);
  }
  article:first-of-type {
    padding-left: 0;
    border-left: 0;
  }
  h3 {
    font-size: 1.2rem;
  }
  article h3 {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 0.1rem 0.7rem;
    min-height: 1.7em;
  }
  h3 small {
    color: var(--muted);
    font-size: 0.93rem;
    font-weight: 500;
    letter-spacing: 0;
  }
  .size {
    margin: 1.5rem 0 0.2rem;
    font-size: clamp(1.625rem, 3cqi, 2.25rem);
    font-weight: 500;
    letter-spacing: -0.025em;
    line-height: 1.1;
    white-space: nowrap;
  }
  .price {
    overflow: clip;
    font-size: 1.12rem;
  }
  .price span {
    display: block;
  }
  .price b {
    font-weight: 660;
  }
  .what {
    margin: 0.9rem 0 1.2rem;
    color: var(--muted);
  }
  article .btn {
    margin-top: auto;
  }
  .note {
    margin-top: 1.4rem;
    color: var(--muted);
  }
  form {
    display: grid;
    gap: 1.1rem;
    max-width: 30rem;
    margin-top: 3rem;
    padding-top: 2rem;
    border-top: 1px solid var(--line);
  }
  form .note {
    margin: 0;
  }
  form > strong {
    font-size: 1.3rem;
  }

  @container orbit (max-width: 900px) {
    .plans {
      display: block;
    }
    .marker {
      display: none;
    }
    article,
    article:first-of-type {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: baseline;
      gap: 0.1rem 1rem;
      padding: 1.1rem 0 1.1rem 0.9rem;
      border-left: 5px solid transparent;
      border-bottom: 1px solid var(--line);
      transition: border-left-color var(--motion-base);
    }
    article.marked {
      border-left-color: var(--accent);
    }
    article h3 {
      min-height: 0;
    }
    .size {
      margin: 0;
      font-size: 1.5rem;
      text-align: right;
      grid-row: span 2;
    }
    .what {
      grid-column: 1 / -1;
      margin: 0.2rem 0 0;
    }
    article .btn {
      grid-column: 1 / -1;
      margin-top: 0.8rem;
    }
    fieldset {
      width: 100%;
      grid-template-columns: repeat(3, 1fr);
    }
  }
</style>
