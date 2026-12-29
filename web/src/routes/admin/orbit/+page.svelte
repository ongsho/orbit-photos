<script lang="ts">
  import { Button } from '@immich/ui';

  let message = $state(''),
    busy = $state(false);
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const form = event.currentTarget as HTMLFormElement;
    const fields = Object.fromEntries(new FormData(form));
    const settle = form.id === 'settle';
    const data = settle
      ? { ...fields, amount: Number(fields.amount), months: Number(fields.months) }
      : {
          ...fields,
          capacity: Number(fields.capacity),
          monthly: Number(fields.monthly),
          enabled: fields.enabled === 'on',
        };
    busy = true;
    message = '';
    try {
      const result = await fetch('/api/orbit/' + form.id, {
        method: settle ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!result.ok) throw new Error();
      message = settle ? 'Payment recorded and plan activated.' : 'Plan updated.';
      form.reset();
    } catch {
      message = 'Update failed. Verify the reference, account, currency and current price.';
    } finally {
      busy = false;
    }
  }
</script>

<main class="mx-auto max-w-xl p-6">
  <h1 class="text-3xl">Orbit subscriptions</h1>
  <p role="status">{message}</p>
  {#snippet plans()}<label>
      Plan code<input name="code" required pattern="lite|standard|pro" placeholder="lite, standard or pro" />
    </label>{/snippet}
  <form id="settle" onsubmit={submit}>
    <h2>Record an independently verified payment</h2>
    <p>Renewals extend the current term. A different plan replaces the remaining term immediately.</p>
    <label>Account email<input type="email" required name="email" /></label>
    {@render plans()}
    <label>Months<select name="months"><option>1</option><option>3</option><option>12</option></select></label>
    <label>Amount in minor units<input type="number" min="1" name="amount" required /></label>
    <label>Currency<input name="currency" pattern="[A-Z]{3}" required /></label>
    <label>Unique payment reference<input name="reference" minlength="6" required /></label>
    <label><input type="checkbox" required /> I verified settlement with the payment provider.</label>
    <Button type="submit" disabled={busy}>Record payment</Button>
  </form>
  <form id="plans" onsubmit={submit}>
    <h2>Change a paid plan</h2>
    <p>
      Capacity and availability change for all subscribers immediately. Quarterly and annual prices use the monthly
      rate.
    </p>
    {@render plans()}
    <label>Capacity in bytes<input name="capacity" type="number" required min="1" /></label>
    <label>Monthly price in minor units<input name="monthly" type="number" required min="1" /></label>
    <label><input type="checkbox" name="enabled" checked /> Active</label>
    <Button type="submit" disabled={busy}>Save plan</Button>
  </form>
</main>

<style>
  form {
    display: grid;
    gap: 1rem;
    margin-block: 2rem;
  }
  h2 {
    font-size: 1.3rem;
    font-weight: 600;
  }
  input:not([type='checkbox']),
  select {
    display: block;
    border: 1px solid currentColor;
    border-radius: 0.5rem;
    padding: 0.5rem;
    width: 100%;
    color: inherit;
    background: transparent;
  }
</style>
