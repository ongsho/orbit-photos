<script lang="ts">
  import UserPageLayout from '#lib/components/layouts/UserPageLayout.svelte';
  import Logo from '#lib/components/shared-components/Logo.svelte';
  import { menuButtonId } from '#lib/components/shared-components/navigation-bar/NavigationBar.svelte';
  import NavbarItem from '#lib/components/sidebar/sidebar-nav-item.svelte';
  import Sidebar from '#lib/components/sidebar/sidebar-shell.svelte';
  import { authManager } from '#lib/managers/auth-manager.svelte.ts';
  import { Route } from '#lib/route.ts';
  import { sidebarModeStore } from '#lib/stores/sidebar-mode.svelte.ts';
  import { sidebarStore } from '#lib/stores/sidebar.svelte.ts';
  import { Button, IconButton } from '@immich/ui';
  import {
    mdiCloudOutline,
    mdiCreditCardOutline,
    mdiDownload,
    mdiHelpCircleOutline,
    mdiImageMultipleOutline,
    mdiMenu,
    mdiMessageOutline,
    mdiTranslate,
  } from '@mdi/js';
  import type { Snippet } from 'svelte';
  import { page } from '$app/state';
  import { orbitLanguage } from './orbit/language.svelte.ts';
  import './orbit/orbit.css';

  let {
    children,
    name = 'Orbit Photos',
    setup = false,
    account = false,
    auth = false,
  }: {
    children: Snippet;
    name?: string;
    setup?: boolean;
    account?: boolean;
    auth?: boolean;
  } = $props();
  const t = orbitLanguage.t;
  const layout = $derived(sidebarModeStore.layout);
  const links = $derived([
    { href: '/', title: t('Overview', 'সারসংক্ষেপ'), icon: mdiImageMultipleOutline },
    { href: '/#albums', title: t('Backup', 'ব্যাকআপ'), icon: mdiCloudOutline },
    { href: '/pricing', title: t('Pricing', 'মূল্য'), icon: mdiCreditCardOutline },
    { href: Route.orbitDownload(), title: t('Download APK', 'এপিকে ডাউনলোড'), icon: mdiDownload },
    { href: '/#faq', title: t('Questions', 'প্রশ্নোত্তর'), icon: mdiHelpCircleOutline },
    { href: '/contact', title: t('Support', 'সহায়তা'), icon: mdiMessageOutline },
  ]);
</script>

{#snippet language()}
  <button class="language" type="button" onclick={() => orbitLanguage.toggle()}>
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d={mdiTranslate} />
    </svg>
    {orbitLanguage.bn ? 'English' : 'বাংলা'}
  </button>
{/snippet}

{#if account}
  <UserPageLayout>
    <div class="orbit-ui account" lang={orbitLanguage.bn ? 'bn' : 'en'}>
      <div class="tools">{@render language()}</div>
      {@render children()}
    </div>
  </UserPageLayout>
{:else}
  <div class="orbit-ui shell" lang={orbitLanguage.bn ? 'bn' : 'en'} data-layout={layout}>
    <header class="site-head">
      {#if layout !== 'expanded'}
        <div class="menu">
          <IconButton
            id={menuButtonId}
            aria-label={t('Main menu', 'প্রধান মেনু')}
            icon={mdiMenu}
            shape="round"
            color="secondary"
            variant="ghost"
            onclick={() => (layout === 'rail' ? sidebarModeStore.toggleRailOverlay() : sidebarStore.toggle())}
            onmousedown={(event: MouseEvent) => {
              if (sidebarStore.isOpen) event.stopPropagation();
            }}
          />
        </div>
      {/if}
      <a class="brand" href="/"><Logo size="small" /><span>{name}</span></a>
      {@render language()}
      {#if authManager.authenticated}
        <Button href={Route.photos()} shape="round">{t('Photos', 'ছবি')}</Button>
      {:else if setup}
        <Button href="/setup" shape="round">{t('Setup', 'সেটআপ')}</Button>
      {:else if !auth}
        <Button href={Route.login()} shape="round">{t('Sign in', 'লগইন')}</Button>
      {/if}
    </header>
    <div class="rail">
      <Sidebar ariaLabel={t('Main', 'প্রধান')}>
        {#each links as link (link.href)}
          <NavbarItem {...link} isActive={() => page.url.pathname + page.url.hash === link.href} />
        {/each}
      </Sidebar>
    </div>
    <main class="panel">{@render children()}</main>
  </div>
{/if}

<style>
  .shell {
    --rail: 16rem;
    display: grid;
    grid-template-columns: var(--rail) minmax(0, 1fr);
    grid-template-rows: var(--head) 1fr;
    min-height: 100dvh;
    background: var(--gallery-chrome);
  }
  .shell[data-layout='rail'] {
    --rail: 5rem;
  }
  .shell[data-layout='overlay'] {
    --rail: 0px;
  }
  .site-head {
    grid-column: 1/-1;
    position: sticky;
    top: 0;
    z-index: 70;
    display: flex;
    align-items: center;
    gap: 0.75rem;
    padding-inline: 1rem 1.5rem;
    background: var(--gallery-chrome);
    font-size: 0.875rem;
  }
  .menu {
    display: grid;
    place-items: center;
  }
  [data-layout='rail'] .menu {
    width: var(--rail);
    margin-inline: -1rem -0.75rem;
  }
  .brand {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    margin-right: auto;
    font-size: 1.25rem;
    font-weight: 500;
    white-space: nowrap;
  }
  .rail {
    position: sticky;
    top: var(--head);
    height: calc(100dvh - var(--head));
    z-index: 65;
  }
  .panel {
    min-width: 0;
    margin: 0 8px 8px 0;
    border-radius: 16px;
    background: var(--paper);
    overflow: clip;
    display: flex;
    flex-direction: column;
    container: orbit / inline-size;
  }
  .language {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    min-height: 40px;
    padding: 0 0.875rem;
    border-radius: 999px;
    cursor: pointer;
    font-size: 0.875rem;
    font-weight: 500;
  }
  .language:hover {
    background: var(--wash);
  }
  .account {
    container: orbit / inline-size;
  }
  .tools {
    display: flex;
    justify-content: flex-end;
    float: right;
    margin-inline-start: 0.5rem;
  }
  @container orbit (max-width: 760px) {
    .tools {
      float: none;
    }
  }
  @media (max-width: 849px) {
    .site-head {
      padding-inline: 0.5rem 1rem;
      gap: 0.5rem;
    }
    .panel {
      margin-inline: 8px;
    }
    .language {
      padding-inline: 0.5rem;
    }
    .brand {
      font-size: 1.05rem;
      gap: 0.45rem;
    }
  }
  @media (max-width: 475px) {
    .brand span {
      display: none;
    }
  }
</style>
