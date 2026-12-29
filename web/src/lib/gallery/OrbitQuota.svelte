<script lang="ts">
  import { Route } from '#lib/route.ts';
  import type { UserAdminResponseDto } from '@immich/sdk';

  let {
    user,
    detail = false,
  }: { user: UserAdminResponseDto & { orbitPlan?: string; orbitReservedBytes?: number }; detail?: boolean } = $props();
  const capacity = $derived(user.quotaSizeInBytes ?? 0);
  const used = $derived(user.quotaUsageInBytes ?? 0);
  const pending = $derived(user.orbitReservedBytes ?? 0);
  const bn = localStorage.getItem('orbit-language') === 'bn';
  function size(n: number) {
    const scale = n === 0 || n >= 1e9 ? 1e9 : n >= 1e6 ? 1e6 : n >= 1000 ? 1000 : 1;
    return (
      new Intl.NumberFormat(bn ? 'bn-BD' : 'en', { maximumFractionDigits: 3 }).format(n / scale) +
      ' ' +
      (scale === 1e9 ? 'GB' : scale === 1e6 ? 'MB' : scale === 1000 ? 'KB' : 'B')
    );
  }
</script>

{#if user.orbitPlan && user.quotaSizeInBytes != null}
  <div>
    <strong>{user.orbitPlan}</strong>
    <p>{size(used)} / {size(capacity)}</p>
    {#if detail}
      <progress
        aria-label={bn ? 'ব্যবহৃত স্টোরেজ' : 'Storage used'}
        value={capacity > 0 ? Math.min(1, used / capacity) : 0}
        max="1"
      ></progress>
      <p>{bn ? 'অপেক্ষমাণ' : 'Pending'} · {size(pending)}</p>
      <p>{bn ? 'অবশিষ্ট' : 'Available'} · {size(Math.max(0, capacity - used - pending))}</p>
    {/if}
  </div>
{:else}
  <span>{bn ? 'প্ল্যান পাওয়া যায়নি' : 'Plan unavailable'}</span>
{/if}
{#if detail}<a class="text-primary underline" href={Route.orbitAdmin()}>
    {bn ? 'প্ল্যান পরিচালনা' : 'Manage plans'}
  </a>{/if}

<style>
  progress {
    width: 100%;
    height: 0.6rem;
  }
  div {
    font-variant-numeric: tabular-nums;
    line-height: 1.6;
  }
</style>
