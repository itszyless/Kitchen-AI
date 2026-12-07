/**
 * Onboarding and nutrition setup are one flow for new users. The progress bar
 * spans both, so it continues instead of restarting at the setup screen.
 */
export const ONBOARDING_STEPS = 14;
/** Typical number of setup questions; the real count varies with the goal. */
export const SETUP_STEPS = 8;
export const onboardingProgress = (position: number) =>
  (position / (ONBOARDING_STEPS + SETUP_STEPS - 1)) * 100;
export const setupProgress = (index: number, total: number) =>
  ((ONBOARDING_STEPS + index) / (ONBOARDING_STEPS + total - 1)) * 100;
