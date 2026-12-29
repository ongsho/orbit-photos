<script lang="ts">
  import OrbitAuthFrame from '#lib/gallery/OrbitAuthFrame.svelte';
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    children?: Snippet;
    withHeader?: boolean;
  }

  let { title, children, withHeader = true }: Props = $props();
</script>

<OrbitAuthFrame title={withHeader ? title : undefined} wide={!withHeader} {children} />
