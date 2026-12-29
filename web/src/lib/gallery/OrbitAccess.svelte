<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import OrbitAuthFrame from './OrbitAuthFrame.svelte';
  import { orbitLanguage } from './orbit/language.svelte.ts';

  type Props = {
    route: string;
    /** The page was opened from an emailed link and sets a password. */
    verify: boolean;
    registrationOpen?: boolean;
    emailEnabled?: boolean;
    notice: Snippet;
  };
  let { route, verify, registrationOpen, emailEnabled, notice }: Props = $props();
  const t = orbitLanguage.t;
  let token = $state(''),
    issue = $state(''),
    sent = $state(false),
    busy = $state(false);

  onMount(() => {
    if (verify) {
      token = location.hash.slice(1);
      history.replaceState(history.state, '', location.pathname);
    }
  });

  async function submit(event: SubmitEvent) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget as HTMLFormElement));
    if (busy) {
      return;
    }
    issue = '';
    if (verify && fields.password !== fields.confirm) {
      issue = 'match';
      return;
    }
    if (verify && new TextEncoder().encode(String(fields.password)).length > 72) {
      issue = 'length';
      return;
    }
    busy = true;
    try {
      const response = await fetch('/api/orbit/' + (verify ? 'verify' : 'email'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          verify
            ? { ...fields, token }
            : route === '/register'
              ? { ...fields, purpose: 'register', accepted: true }
              : { ...fields, purpose: 'reset' },
        ),
        cache: 'no-store',
      });
      if (!response.ok) {
        throw new Error(String(response.status));
      }
      sent = true;
    } catch (error) {
      issue = error instanceof Error && error.message === '429' ? 'rate' : verify ? 'token' : 'fail';
    } finally {
      busy = false;
    }
  }
</script>

<OrbitAuthFrame
  title={verify
    ? t('Set your password', 'পাসওয়ার্ড নির্ধারণ করুন')
    : route === '/register'
      ? t('Create your account', 'অ্যাকাউন্ট খুলুন')
      : t('Recover your account', 'অ্যাকাউন্ট পুনরুদ্ধার করুন')}
>
  <div class="stack">
    {@render notice()}
    {#if issue}
      <p class="notice" role="alert">
        {issue === 'match'
          ? t('Passwords do not match.', 'পাসওয়ার্ড দুটি মিলছে না।')
          : issue === 'length'
            ? t('Use a password of at most 72 bytes.', 'পাসওয়ার্ড সর্বোচ্চ ৭২ বাইটের হতে হবে।')
            : issue === 'rate'
              ? t('Too many requests. Try again later.', 'অনেকবার চেষ্টা হয়েছে। পরে আবার চেষ্টা করুন।')
              : issue === 'token'
                ? t(
                    'This link may have expired or been used. Request a new link.',
                    'লিংকটি ব্যবহৃত বা মেয়াদোত্তীর্ণ হতে পারে। নতুন লিংক নিন।',
                  )
                : t('Unable to send an email. Please try again later.', 'ইমেইল পাঠানো যায়নি। পরে আবার চেষ্টা করুন।')}
      </p>
    {/if}

    {#if sent}
      <p class="notice" role="status">
        {verify
          ? t('Password saved. You can sign in now.', 'পাসওয়ার্ড সংরক্ষিত হয়েছে। এখন লগইন করুন।')
          : t(
              'If eligible, check your email for a link. It expires in 30 minutes.',
              'যোগ্য হলে ইমেইলে লিঙ্ক পাবেন। মেয়াদ ৩০ মিনিট।',
            )}
      </p>
      {#if !verify}
        <button class="btn" type="button" onclick={() => (sent = false)}>
          {t('Request another email', 'আবার ইমেইল পাঠান')}
        </button>
      {/if}
    {:else if verify && !/^[a-f0-9]{64}$/.test(token)}
      <p>{t('Open the complete link from your email.', 'ইমেইলে পাওয়া সম্পূর্ণ লিংকটি খুলুন।')}</p>
    {:else if registrationOpen && !verify && emailEnabled === false}
      <p class="notice" role="status">
        {route === '/register'
          ? t(
              'Registration is paused while email verification is unavailable.',
              'ইমেইল যাচাই বন্ধ থাকায় আপাতত নতুন অ্যাকাউন্ট খোলা যাচ্ছে না।',
            )
          : t('Password reset emails are temporarily unavailable.', 'পাসওয়ার্ড রিসেট ইমেইল আপাতত বন্ধ আছে।')}
      </p>
      <a class="btn" href="/contact">{t('Contact support', 'সহায়তা নিন')}</a>
    {:else if registrationOpen && (verify || emailEnabled)}
      {#if !verify}
        <p>
          {route === '/register'
            ? t(
                'Verify your email first, then choose a password. The free plan includes the local Android gallery and no cloud storage.',
                'আগে ইমেইল যাচাই করে তারপর পাসওয়ার্ড দিন। ফ্রি প্ল্যানে অ্যান্ড্রয়েড গ্যালারি ব্যবহার করা যায়, ক্লাউড স্টোরেজ নেই।',
              )
            : t('Enter your account email to request a reset link.', 'রিসেট লিংক পেতে অ্যাকাউন্টের ইমেইল দিন।')}
        </p>
      {/if}
      <form class="stack" onsubmit={submit}>
        {#if verify}
          <label class="field">
            {t('New password (12 or more characters)', 'নতুন পাসওয়ার্ড (কমপক্ষে ১২ অক্ষর)')}
            <input name="password" type="password" autocomplete="new-password" required minlength="12" maxlength="72" />
          </label>
          <label class="field">
            {t('Confirm password', 'পাসওয়ার্ড নিশ্চিত করুন')}
            <input name="confirm" type="password" autocomplete="new-password" required />
          </label>
        {:else}
          {#if route === '/register'}
            <label class="field">
              {t('Full name', 'পুরো নাম')}
              <input name="name" autocomplete="name" maxlength="100" required />
            </label>
          {/if}
          <label class="field">
            {t('Email', 'ইমেইল')}
            <input name="email" type="email" autocomplete="email" required />
          </label>
          {#if route === '/register'}
            <label class="accept">
              <input required type="checkbox" />
              <span>
                {t('I accept the', 'আমি সম্মত')} <a class="link" href="/terms">{t('terms', 'শর্তাবলি')}</a>
                {t('and', 'এবং')} <a class="link" href="/privacy">{t('privacy policy', 'গোপনীয়তা নীতি')}</a>
              </span>
            </label>
          {/if}
        {/if}
        <button type="submit" class="btn solid" disabled={busy}>
          {verify ? t('Save password', 'সংরক্ষণ করুন') : t('Send email', 'ইমেইল পাঠান')}
        </button>
      </form>
    {:else if registrationOpen === false}
      <p>{t('Account setup is unavailable.', 'অ্যাকাউন্ট খোলা যাচ্ছে না।')}</p>
    {/if}

    <div class="links">
      {#if verify && !sent}
        <a class="link" href={route === '/verify-email' ? '/register' : '/forgot-password'}>
          {t('Request a new link', 'নতুন লিংক নিন')}
        </a>
      {/if}
      <a class="link" href="/auth/login">{t('Sign in', 'লগইন')}</a>
    </div>
  </div>
</OrbitAuthFrame>

<style>
  .stack {
    display: grid;
    gap: 1.2rem;
  }
  .accept {
    display: flex;
    gap: 0.7rem;
    align-items: baseline;
  }
  .accept input {
    flex: none;
    width: 1.1rem;
    height: 1.1rem;
    translate: 0 0.15rem;
  }
  .links {
    display: flex;
    flex-wrap: wrap;
    gap: 0.6rem 1.6rem;
    margin-top: 0.4rem;
  }
</style>
