<script lang="ts">
  import { orbitLanguage } from './orbit/language.svelte.ts';
  import { photoCredits } from './orbit/samples.ts';

  let {
    route,
    config,
  }: { route: string; config?: { name: string; company: string; source: string; support: string } } = $props();
  const t = orbitLanguage.t;
  const reachable = $derived(!!config && !config.support.endsWith('@example.com'));
</script>

<div class="text">
  {#if route === '/source'}
    <h1>{t('Source code', 'সোর্স কোড')}</h1>
    <p>{config?.name} · {config?.company} · GNU AGPLv3</p>
    <p>
      Based on <a class="link" href="https://github.com/open-noodle/gallery">Noodle Gallery</a> and
      <a class="link" href="https://github.com/immich-app/immich">Immich</a>.
    </p>
    {#if config}
      <a class="btn" href={config.source}>
        {t('View corresponding source and build files', 'সোর্স কোড ও বিল্ড ফাইল দেখুন')}
      </a>
    {/if}
    <h2>{t('Photo credits', 'ছবির কৃতজ্ঞতা')}</h2>
    <ul>
      {#each photoCredits as photo (photo.href)}
        <li>
          <a class="link" href={photo.href}>{photo.title}</a>
          {photo.author} · {photo.license}
        </li>
      {/each}
    </ul>
    <p>
      {t(
        'Photos were resized and cropped for this site. The typeface is Anek by Ek Type, SIL Open Font License.',
        'এই সাইটের জন্য ছবিগুলোর আকার বদলানো ও কাটা হয়েছে। ফন্ট: Ek Type-এর Anek, SIL Open Font License।',
      )}
    </p>
  {:else if route === '/contact'}
    <h1>{t('Support', 'সহায়তা')}</h1>
    <p>
      {t(
        'For help with access, payments or storage, describe what happened and include your payment reference if relevant. Never share a password or verification code.',
        'অ্যাকাউন্ট, পেমেন্ট বা স্টোরেজের সমস্যা বিস্তারিত লিখুন। প্রয়োজনে পেমেন্ট রেফারেন্স দিন। পাসওয়ার্ড বা যাচাইকরণ কোড দেবেন না।',
      )}
    </p>
    {#if config && !reachable}
      <p>
        {t(
          'During private testing, contact the person who invited you.',
          'পরীক্ষামূলক সময়ে যিনি আপনাকে আমন্ত্রণ জানিয়েছেন তাঁর সঙ্গে যোগাযোগ করুন।',
        )}
      </p>
    {/if}
  {:else if route === '/privacy'}
    <h1>{t('Privacy', 'গোপনীয়তা')}</h1>
    <p>
      {t(
        'We use your email for sign-in and recovery. Backup sends selected media and associated metadata to cloud storage. Review album choices before enabling it.',
        'লগইন ও পুনরুদ্ধারের জন্য ইমেইল ব্যবহার করা হয়। ব্যাকআপ চালু করলে নির্বাচিত ফাইল ও সংশ্লিষ্ট তথ্য ক্লাউডে যায়।',
      )}
    </p>
  {:else if route === '/terms'}
    <h1>{t('Terms', 'শর্তাবলি')}</h1>
    <p>
      {t(
        'Only upload media you have permission to store. Keep a separate copy of important files. Cloud uploads require an active plan and available space.',
        'শুধু অনুমোদিত ফাইল আপলোড করুন। গুরুত্বপূর্ণ ফাইলের আলাদা কপি রাখুন। আপলোডের জন্য সক্রিয় প্ল্যান ও খালি জায়গা প্রয়োজন।',
      )}
    </p>
  {:else if route === '/refund'}
    <h1>{t('Refunds', 'ফেরত')}</h1>
    <p>
      {t(
        'Contact support about a payment using its reference. Never send card numbers or passwords.',
        'পেমেন্টের রেফারেন্সসহ যোগাযোগ করুন। কার্ড নম্বর বা পাসওয়ার্ড পাঠাবেন না।',
      )}
    </p>
  {/if}
  {#if config && reachable && route !== '/'}
    <a class="link" href={'mailto:' + config.support}>{config.support}</a>
  {/if}
</div>

<style>
  h1 {
    font-size: clamp(2.4rem, 5vw, 4rem);
    font-stretch: 88%;
  }
  .text h2 {
    margin-top: 3.5rem;
    font-size: 1.6rem;
  }
  p {
    max-width: 58ch;
    margin: 1.3rem 0;
    color: var(--muted);
    font-size: 1.18rem;
  }
  ul {
    margin-top: 1rem;
    color: var(--muted);
  }
  li {
    padding: 0.3rem 0;
    overflow-wrap: anywhere;
  }
</style>
