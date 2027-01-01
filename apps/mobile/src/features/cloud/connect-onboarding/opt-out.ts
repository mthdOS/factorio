import { loadPreferences, updatePreferences } from "../../../persistence/imperative";

// Lives apart from cloud/connect-onboarding/index.ts so cloud/account/service.ts (which
// imports the request signal) never pulls the persistence adapter into its
// module graph; that breaks features/cloud/auth-provider.test.ts suite loading.

export async function isConnectOnboardingOptedOut(accountId: string): Promise<boolean> {
  const preferences = await loadPreferences();
  return preferences.connectOnboardingOptOutAccounts?.includes(accountId) ?? false;
}

export async function optOutOfConnectOnboarding(accountId: string): Promise<void> {
  await updatePreferences((current) => {
    const optedOut = current.connectOnboardingOptOutAccounts ?? [];
    return optedOut.includes(accountId)
      ? {}
      : { connectOnboardingOptOutAccounts: [...optedOut, accountId] };
  });
}
