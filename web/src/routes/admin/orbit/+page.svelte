<script lang="ts">
  import { amountMinor, decimal, money, type Plan } from '#lib/gallery/orbit-plan.ts';
  import { orbitLanguage } from '#lib/gallery/orbit/language.svelte.ts';
  import { Route } from '#lib/route.ts';
  import { Button } from '@immich/ui';
  import { onMount } from 'svelte';

  const bn = $derived(orbitLanguage.bn);
  let busy = $state(false),
    message = $state(''),
    failed = $state(false);
  let catalog = $state<{
    plans: Plan[];
    config: { currency: string; name: string };
    gateways: { provider: string; mode: string }[];
  }>();
  let emailEnabled = $state<boolean>();
  const t = (en: string, bd: string) => (bn ? bd : en);
  const paid = $derived(catalog?.plans.filter((p) => p.months === 1 && p.upload) ?? []);
  let code = $state(''),
    cycle = $state(1),
    editCode = $state(''),
    gb = $state(''),
    monthly = $state(''),
    enabled = $state(false);
  const selected = $derived(catalog?.plans.find((p) => p.code === code && p.months === cycle && p.upload));
  const currency = $derived(catalog?.config.currency ?? '');
  function selectPlan(next: string) {
    editCode = next;
    const item = paid.find((p) => p.code === next);
    gb = item ? decimal(item.capacity, 9) : '';
    monthly = item ? decimal(item.amount) : '';
    enabled = !!item;
  }
  async function refresh() {
    try {
      const res = await fetch('/api/orbit/plans', { cache: 'no-store' });
      if (!res.ok) throw new Error();
      catalog = await res.json();
      if (!paid.some((p) => p.code === code)) code = paid[0]?.code ?? '';
      selectPlan(editCode || code || 'lite');
    } catch {
      message = t('Unable to load plans. Refresh the page.', 'প্ল্যান দেখা যাচ্ছে না। পেজটি আবার খুলুন।');
      failed = true;
      catalog = undefined;
    }
  }
  onMount(() => {
    void refresh();
    void fetch('/api/server/features', { cache: 'no-store' })
      .then(async (r) => {
        if (r.ok) emailEnabled = (await r.json()).email;
      })
      .catch(() => undefined);
  });
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (busy || !catalog) return;
    const form = event.currentTarget as HTMLFormElement;
    const fields = new FormData(form);
    const settle = form.id === 'settle';
    const capacity = amountMinor(gb, 9),
      price = amountMinor(monthly);
    const amount = amountMinor(String(fields.get('amount') ?? ''));
    failed = true;
    if (settle && (!selected || !amount || String(amount) !== String(selected.amount))) {
      message = t(
        'The verified payment must match the full price shown.',
        'যাচাই করা পেমেন্টের পরিমাণ প্রদর্শিত মূল্যের সমান হতে হবে।',
      );
      return;
    }
    if (!settle && (!editCode || !capacity || !price || price > 750599937895082)) {
      message = t(
        'Use a positive capacity and a valid price with up to two decimal places.',
        'সঠিক জিবি এবং দশমিকের পর সর্বোচ্চ দুই সংখ্যায় মূল্য দিন।',
      );
      return;
    }
    const data = settle
      ? {
          email: String(fields.get('email')).trim(),
          reference: String(fields.get('reference')).trim(),
          amount,
          currency,
          code,
          months: cycle,
        }
      : { code: editCode, monthly: price, capacity, enabled };
    const prompt = settle
      ? t('Confirm a verified payment for', 'যাচাই করা পেমেন্ট নিশ্চিত করুন') +
        ' ' +
        data.email +
        ' · ' +
        selected?.name +
        ' · ' +
        money(selected!)
      : t('Apply this change to all subscribers now?', 'সব গ্রাহকের জন্য এখনই পরিবর্তনটি কার্যকর করবেন?') +
        ' ' +
        editCode +
        ' · ' +
        gb +
        ' GB · ' +
        currency +
        ' ' +
        monthly;
    if (!window.confirm(prompt)) return;
    busy = true;
    message = '';
    try {
      const r = await fetch('/api/orbit/' + form.id, {
        method: settle ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!r.ok) throw new Error();
      const result = await r.json();
      if (!(settle ? result.activated : result.updated)) throw new Error();
      failed = false;
      message = settle
        ? t('Payment recorded and subscription activated.', 'পেমেন্ট নথিভুক্ত এবং সাবস্ক্রিপশন চালু হয়েছে।')
        : t('Plan updated.', 'প্ল্যান আপডেট হয়েছে।');
      if (settle) {
        form.reset();
        cycle = 1;
        code = paid[0]?.code ?? '';
      } else await refresh();
    } catch {
      message = t(
        'Could not save. Check the account, reference and current price before retrying.',
        'সংরক্ষণ করা যায়নি। আবার চেষ্টা করার আগে অ্যাকাউন্ট, রেফারেন্স ও মূল্য যাচাই করুন।',
      );
    } finally {
      busy = false;
    }
  }
  let batch = $state<{ codes: string[]; code: string; months: number }>();
  let issuing = $state(false);
  let issueFailed = $state(false);
  let copied = $state(false);
  async function issue(event: SubmitEvent) {
    event.preventDefault();
    if (issuing) return;
    const fields = new FormData(event.currentTarget as HTMLFormElement);
    const request = {
      code: String(fields.get('plan')),
      months: Number(fields.get('months')),
      count: Number(fields.get('count')),
    };
    if (
      !window.confirm(
        t('Issue single-use codes for', 'একবার ব্যবহারযোগ্য কোড তৈরি করবেন') +
          ' ' +
          request.code +
          ' · ' +
          request.months +
          ' ' +
          t('months', 'মাস') +
          ' × ' +
          request.count +
          '?',
      )
    )
      return;
    issuing = true;
    issueFailed = false;
    copied = false;
    try {
      const res = await fetch('/api/orbit/codes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        cache: 'no-store',
        body: JSON.stringify(request),
      });
      if (!res.ok) throw new Error();
      batch = await res.json();
    } catch {
      issueFailed = true;
    } finally {
      issuing = false;
    }
  }
</script>

<main lang={bn ? 'bn' : 'en'}>
  <header>
    <a href={Route.orbitAccount()}>← {t('Account', 'অ্যাকাউন্ট')}</a>
    <a href={Route.systemSettings()}>{t('System settings', 'সিস্টেম সেটিংস')}</a>
    <button type="button" onclick={() => orbitLanguage.toggle()}>
      {bn ? 'English' : 'বাংলা'}
    </button>
  </header>
  <h1>{t('Subscription management', 'সাবস্ক্রিপশন পরিচালনা')}</h1>
  {#if message}<p class="message" role={failed ? 'alert' : 'status'}>{message}</p>{/if}
  {#if catalog}
    <p>
      {catalog.config.name} · {t('Online checkout', 'অনলাইন পেমেন্ট')} — {catalog.gateways
        .map((g) => g.provider + ' (' + g.mode + ')')
        .join(', ') || t('Off', 'বন্ধ')}
      {#if emailEnabled !== undefined}
        · {t('Email', 'ইমেইল')} — {emailEnabled ? t('On', 'চালু') : t('Off', 'বন্ধ')}{/if}
    </p>
    <div class="catalog">
      {#each catalog.plans.filter((p) => p.months === 1) as plan (plan.code)}
        <article>
          <strong>{plan.name}</strong>
          <h2>{decimal(plan.capacity, 9)} GB</h2>
          <p>{money(plan)} / {t('month', 'মাস')}</p>
        </article>
      {/each}
    </div>
    <form onsubmit={issue} class="codes">
      <h2>{t('Payment codes', 'পেমেন্ট কোড')}</h2>
      <p>
        {t(
          'Each code activates one subscription without payment. Redeem within 30 days. Copy before leaving this page.',
          'প্রতিটি কোডে পেমেন্ট ছাড়াই একটি সাবস্ক্রিপশন চালু হবে। ৩০ দিনের মধ্যে ব্যবহার করুন। পেজ ছাড়ার আগেই কপি করুন।',
        )}
      </p>
      <div class="inputs">
        <label>
          {t('Plan', 'প্ল্যান')}<select name="plan" required>
            {#each paid as plan (plan.code)}<option value={plan.code}>
                {plan.name} · {decimal(plan.capacity, 9)} GB
              </option>{/each}
          </select>
        </label>
        <label>
          {t('Duration', 'মেয়াদ')}<select name="months">
            {#each [1, 3, 12] as n (n)}<option value={n}>{n} {t(n === 1 ? 'month' : 'months', 'মাস')}</option>{/each}
          </select>
        </label>
        <label>{t('Quantity', 'সংখ্যা')}<input type="number" name="count" min="1" max="50" value="1" required /></label>
      </div>
      <Button type="submit" disabled={issuing || !paid.length || !!batch}>{t('Generate codes', 'কোড তৈরি করুন')}</Button>
      {#if issueFailed}<p role="alert">
          {t(
            'Unable to issue codes. Check permissions and plan availability.',
            'কোড তৈরি হয়নি। অনুমতি ও প্ল্যান যাচাই করুন।',
          )}
        </p>{/if}
      {#if batch}
        <strong>{batch.code} · {batch.months} {t('months', 'মাস')} · {batch.codes.length} {t('codes', 'কোড')}</strong>
        <textarea
          readonly
          aria-label={t('Generated codes', 'তৈরি করা কোড')}
          rows={Math.min(8, batch.codes.length + 1)}
          value={batch.codes.join('\n')}></textarea>
        <Button
          type="button"
          onclick={async () => {
            if (batch)
              try {
                await navigator.clipboard.writeText(batch.codes.join('\n'));
                copied = true;
              } catch {
                window.alert(t('Select the codes and copy manually.', 'কোডগুলো নির্বাচন করে কপি করুন।'));
              }
          }}
        >
          {copied ? t('Copied', 'কপি হয়েছে') : t('Copy codes', 'কোড কপি করুন')}
        </Button>
        <button
          type="button"
          onclick={() => {
            if (
              copied ||
              window.confirm(
                t('Clear these codes? You cannot view them again.', 'মুছে ফেলবেন? কোডগুলো আবার দেখা যাবে না।'),
              )
            )
              batch = undefined;
          }}
        >
          {t('Clear and start again', 'নতুন কোড তৈরি করুন')}
        </button>
      {/if}
    </form>
    <div class="editors">
      <form id="settle" onsubmit={submit}>
        <h2>{t('Record payment', 'পেমেন্ট নথিভুক্ত করুন')}</h2>
        <p>
          {t(
            'Renewing extends the current term. Switching plans replaces the remaining term immediately.',
            'নবায়নে মেয়াদ বাড়বে। প্ল্যান বদলালে বর্তমান মেয়াদের বাকি সময় বাতিল হবে।',
          )}
        </p>
        <label>
          {t('Account email', 'অ্যাকাউন্টের ইমেইল')}<input name="email" type="email" autocomplete="off" required />
        </label>
        <label>
          {t('Plan', 'প্ল্যান')}<select required bind:value={code}>
            {#each paid as p (p.code)}<option value={p.code}>{p.name}</option>{/each}
          </select>
        </label>
        <label>
          {t('Billing period', 'মেয়াদ')}<select bind:value={cycle}>
            {#each [1, 3, 12] as m (m)}<option value={m}>{m} {t(m === 1 ? 'month' : 'months', 'মাস')}</option>{/each}
          </select>
        </label>
        {#if selected}<strong>{t('Expected payment', 'প্রাপ্য মূল্য')} · {money(selected)}</strong>{/if}
        <label>
          {t('Amount received', 'প্রাপ্ত পরিমাণ')} ({currency})<input name="amount" inputmode="decimal" required />
        </label>
        <label>
          {t('Unique reference', 'ইউনিক রেফারেন্স')}<input name="reference" minlength="6" maxlength="128" required />
        </label>
        <label>
          <input type="checkbox" required />
          {t('I verified this payment with the provider.', 'পেমেন্ট প্রদানকারীর মাধ্যমে লেনদেন যাচাই করেছি।')}
        </label>
        <Button type="submit" disabled={!selected || busy}>{t('Record payment', 'পেমেন্ট নিশ্চিত করুন')}</Button>
      </form>
      <form id="plans" onsubmit={submit}>
        <h2>{t('Edit plan', 'প্ল্যান পরিবর্তন করুন')}</h2>
        <p>
          {t(
            'Changes apply to all subscribers. Quarterly and yearly prices follow the monthly rate.',
            'পরিবর্তন সবার জন্য প্রযোজ্য। ত্রৈমাসিক ও বার্ষিক মূল্য মাসিক দর থেকে হিসাব করা হয়।',
          )}
        </p>
        <label>
          {t('Plan', 'প্ল্যান')}<select value={editCode} onchange={(e) => selectPlan(e.currentTarget.value)} required>
            {#each ['lite', 'standard', 'pro'] as id (id)}
              {@const plan = paid.find((p) => p.code === id)}
              <option value={id}>{plan?.name ?? id + ' · ' + t('Inactive', 'নিষ্ক্রিয়')}</option>
            {/each}
          </select>
        </label>
        <label>{t('Cloud storage', 'ক্লাউড স্টোরেজ')} (GB)<input required inputmode="decimal" bind:value={gb} /></label>
        <label>
          {t('Monthly price', 'মাসিক মূল্য')} ({currency})<input required inputmode="decimal" bind:value={monthly} />
        </label>
        <label><input type="checkbox" bind:checked={enabled} /> {t('Active', 'সক্রিয়')}</label>
        <Button type="submit" disabled={busy}>{t('Save plan', 'সংরক্ষণ করুন')}</Button>
      </form>
    </div>
  {:else if !failed}<p>{t('Loading…', 'লোড হচ্ছে…')}</p>{/if}
</main>

<style>
  .codes {
    margin-bottom: 1.4rem;
  }
  .inputs {
    display: grid;
    gap: 1rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 11rem), 1fr));
  }
  textarea {
    width: 100%;
    min-width: 0;
    padding: 0.8rem;
    background: var(--panel);
    border-radius: 0.8rem;
    font-family: monospace;
  }
  main {
    max-width: 1100px;
    padding: 2rem 5vw;
    margin: auto;
    color: #161932;
    line-height: 1.6;
    --stroke: #d9dce8;
    --panel: #f6f7fc;
    --link: #3933ad;
  }
  :global(.dark) main {
    color: #eee;
    --stroke: #494959;
    --panel: #1e2133;
    --link: #b4b9ff;
    color-scheme: dark;
  }
  header {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    font-weight: 600;
    color: var(--link);
  }
  header a:first-child {
    margin-right: auto;
  }
  button {
    cursor: pointer;
  }
  h1 {
    font-size: clamp(1.8rem, 4vw, 2.8rem);
    font-weight: 700;
    letter-spacing: -0.03em;
    margin: 2rem 0 1rem;
  }
  h2 {
    font-size: 1.35rem;
    font-weight: 700;
  }
  .catalog,
  .editors,
  form {
    display: grid;
    gap: 1rem;
  }
  .catalog {
    grid-template-columns: repeat(4, 1fr);
    margin-block: 2rem;
  }
  .editors {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: start;
  }
  article,
  form,
  .message {
    padding: 1.3rem;
    border: 1px solid var(--stroke);
    border-radius: 1.2rem;
  }
  article,
  .message {
    background: var(--panel);
  }
  .message {
    position: sticky;
    top: 1rem;
    z-index: 2;
  }
  strong {
    color: var(--link);
  }
  input:not([type='checkbox']),
  select {
    display: block;
    padding: 0.65rem;
    border: 1px solid var(--stroke);
    background: var(--panel);
    width: 100%;
    margin-top: 0.3rem;
    border-radius: 0.65rem;
  }
  @media (max-width: 760px) {
    .catalog {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    .editors {
      grid-template-columns: 1fr;
    }
    article {
      padding: 1rem;
    }
  }
</style>
