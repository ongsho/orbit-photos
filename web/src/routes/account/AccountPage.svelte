<script lang="ts">
  import Orbit from '#lib/gallery/Orbit.svelte';
  import DeviceList from '../(user)/user-settings/DeviceList.svelte';
  import UserProfileSettings from '../(user)/user-settings/UserProfileSettings.svelte';
</script>

<Orbit>
  {#snippet profile()}<UserProfileSettings />{/snippet}
  {#snippet devices()}<DeviceList />{/snippet}
</Orbit>
