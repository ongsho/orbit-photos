<script lang="ts">
  import { executeMutation } from '#lib/queries/client.ts';
  import { updateAdminOnboardingMutation } from '#lib/queries/system-metadata.query.ts';
  import { setUserOnboardingMutation } from '#lib/queries/user.query.ts';
  import { Route } from '#lib/route.ts';
  import { mdiCloudCheckOutline, mdiHarddisk, mdiIncognito } from '@mdi/js';
  import { t } from 'svelte-i18n';
  import { goto } from '$app/navigation';
  import { page } from '$app/state';
  import OnboardingBackup from './OnboardingBackup.svelte';
  import OnboardingCard from './OnboardingCard.svelte';
  import OnboardingServerPrivacy from './OnboardingServerPrivacy.svelte';
  import OnboardingStorageTemplate from './OnboardingStorageTemplate.svelte';

  const onboardingSteps = $derived([
    {
      name: 'server_privacy',
      component: OnboardingServerPrivacy,
      title: $t('server_privacy'),
      icon: mdiIncognito,
    },
    {
      name: 'storage_template',
      component: OnboardingStorageTemplate,
      title: $t('admin.storage_template_settings'),
      icon: mdiHarddisk,
    },
    {
      name: 'backup',
      component: OnboardingBackup,
      title: $t('admin.backup_onboarding_title'),
      icon: mdiCloudCheckOutline,
    },
  ]);

  const index = $derived.by(() => {
    const stepState = page.url.searchParams.get('step');
    const temporaryIndex = onboardingSteps.findIndex((step) => step.name === stepState);
    return temporaryIndex === -1 ? 0 : temporaryIndex;
  });
  const previousStepIndex = $derived(index - 1);
  const nextStepIndex = $derived(index + 1);

  const finishUserOnboarding = () =>
    executeMutation(setUserOnboardingMutation, [{ onboardingDto: { isOnboarded: true } }], {
      onSuccess: () => void goto(Route.photos()),
    });

  const handleNextClicked = async () => {
    if (nextStepIndex === onboardingSteps.length) {
      await executeMutation(updateAdminOnboardingMutation, [{ adminOnboardingUpdateDto: { isOnboarded: true } }], {
        onSuccess: () => void finishUserOnboarding(),
      });
    } else {
      await goto(Route.onboarding({ step: onboardingSteps[nextStepIndex].name }));
    }
  };

  const handlePrevious = async () => {
    if (previousStepIndex === -1) {
      return;
    }

    await goto(Route.onboarding({ step: onboardingSteps[previousStepIndex].name }));
  };

  const OnboardingStep = $derived(onboardingSteps[index].component);
</script>

<section id="onboarding-page" class="flex min-h-dvh min-w-dvw p-4">
  <div class="flex w-full flex-col">
    <div class="h-2 rounded-md bg-gray-300 dark:bg-gray-600">
      <div
        class="progress-bar h-2 rounded-md bg-primary transition-all duration-200 ease-out"
        style="width: {(index / onboardingSteps.length) * 100}%"
      ></div>
    </div>
    <div class="m-auto flex w-[min(100%,800px)] place-content-center place-items-center py-8">
      <OnboardingCard
        title={onboardingSteps[index].title}
        icon={onboardingSteps[index].icon}
        onNext={handleNextClicked}
        onPrevious={handlePrevious}
        previousTitle={onboardingSteps[previousStepIndex]?.title}
        nextTitle={onboardingSteps[nextStepIndex]?.title}
      >
        <OnboardingStep />
      </OnboardingCard>
    </div>
  </div>
</section>
