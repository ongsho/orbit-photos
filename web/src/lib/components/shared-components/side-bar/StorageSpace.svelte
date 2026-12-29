<script lang="ts">
  import { authManager } from '#lib/managers/auth-manager.svelte.ts';
  import { createQuery } from '#lib/queries/client.ts';
  import { getStorageQuery } from '#lib/queries/server-info.query.ts';
  import { Icon, LoadingSpinner, Meter } from '@immich/ui';
  import { mdiCloudOutline } from '@mdi/js';
  import { t } from 'svelte-i18n';

  let { compact = false }: { compact?: boolean } = $props();
  const query = createQuery(() => {
    const options = getStorageQuery();
    return {
      ...options,
      queryKey: [...options.queryKey, authManager.user.id],
      refetchOnWindowFocus: 'always' as const,
    };
  });
  const storage = $derived(query.data);
  const used = $derived(storage?.diskUseRaw ?? 0);
  const capacity = $derived(storage?.diskSizeRaw ?? 0);
  const label = $derived(
    storage ? $t('storage_usage', { values: { used: storage.diskUse, available: storage.diskSize } }) : $t('storage'),
  );
  const thresholds = [
    { from: 0.8, className: 'bg-warning' },
    { from: 0.95, className: 'bg-danger' },
  ];
</script>

{#if compact}
  <div
    data-testid="rail-storage"
    class="mt-auto mb-6 flex justify-center py-2"
    data-used={used}
    data-available={capacity}
    title={label}
  >
    <Icon icon={mdiCloudOutline} size="1.375em" aria-label={$t('storage')} />
  </div>
{:else}
  <div class="min-w-52 bg-light-100 p-4 text-sm" title={label}>
    {#if storage}
      <Meter
        size="tiny"
        class="bg-light-200"
        containerClass="gap-2 leading-6"
        label={$t('storage')}
        valueLabel={label}
        value={capacity > 0 ? Math.min(1, used / capacity) : 0}
        {thresholds}
      />
    {:else}
      <p class="mb-4 font-medium text-immich-dark-gray dark:text-white">{$t('storage')}</p>
      {#if query.isPending}<LoadingSpinner />{:else}<button type="button" onclick={() => query.refetch()}>
          {$t('retry')}
        </button>{/if}
    {/if}
  </div>
{/if}
