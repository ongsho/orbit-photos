<script lang="ts">
  import { onMount } from 'svelte';

  type Receipt = {
    reference: string;
    plan: string;
    paid_at: string;
    valid_until: string;
    amount: string;
    currency: string;
  };
  let receipts = $state<Receipt[]>(),
    error = $state(false);
  onMount(() => {
    void fetch('/api/orbit/receipts', { cache: 'no-store' })
      .then((r) => {
        if (!r.ok) throw new Error();
        return r.json();
      })
      .then((v) => (receipts = v))
      .catch(() => (error = true));
  });
</script>

<main class="mx-auto max-w-3xl p-8">
  <a href="/account">← Account</a>
  <h1 class="my-8 text-3xl">Payment history</h1>
  {#if error}<p role="alert">Could not load payments.</p>
  {:else if receipts}
    {#each receipts as row}
      {@const amount = String(row.amount).padStart(3, '0')}
      <article class="border-b py-4">
        <strong>{row.plan} · {row.currency} {amount.slice(0, -2)}.{amount.slice(-2)}</strong>
        <p>{new Date(row.paid_at).toLocaleDateString()} · {row.reference}</p>
        <p>Paid through {new Date(row.valid_until).toLocaleDateString()}</p>
      </article>
    {:else}<p>No verified payments yet.</p>{/each}
  {:else}<p>Loading…</p>{/if}
</main>
