import { membership } from "./entitlements";

/**
 * Plan catalogue for the Plus screen. Prices stay null until a billing provider
 * (App Store / Google Play, e.g. through RevenueCat) supplies localized prices,
 * trial eligibility and renewal terms. The UI never shows an invented price.
 */
export type Plan = {
  id: "yearly" | "monthly";
  title: string;
  period: "year" | "month";
  /** Localized full price from the store, e.g. "€29.99". */
  price: string | null;
  /** Optional supporting monthly equivalent for yearly plans. */
  perMonth: string | null;
  trialDays: number | null;
};
export const plans: Plan[] = [
  {
    id: "yearly",
    title: "Yearly",
    period: "year",
    price: null,
    perMonth: null,
    trialDays: null,
  },
  {
    id: "monthly",
    title: "Monthly",
    period: "month",
    price: null,
    perMonth: null,
    trialDays: null,
  },
];
export const billingEnabled = membership.billingEnabled;
export const plusBenefits = [
  {
    title: "Scan your fridge",
    body: "Turn a photo of your shelves into pantry items you can review.",
  },
  {
    title: "Smarter swaps",
    body: "Up to five substitution ideas that consider each ingredient's role.",
  },
  {
    title: "Recipes that fit",
    body: "Dinner ideas matched to what you have, your diet and your time.",
  },
] as const;
