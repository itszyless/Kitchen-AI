import { membership } from "./entitlements";

/**
 * Plan catalogue for Plus screens.
 *
 * PREVIEW: billing is not connected. Prices below are the owner's planned demo
 * values so screens can be reviewed. They are labeled "Preview prices" in the UI
 * and must be replaced by localized store prices (RevenueCat offerings) before
 * release. The welcome offer is the same for everyone and must exist as a real
 * introductory offer in App Store Connect / Google Play, measured against the
 * regular yearly price that is actually charged afterwards.
 */
export type Plan = {
  id: "yearly" | "monthly";
  title: string;
  period: "year" | "month";
  /** Regular localized price per period. */
  price: string;
  priceValue: number;
  /** Introductory price for the first period, if any. */
  introPrice?: string;
  introValue?: number;
};
export const pricingSource: "preview" | "store" = "preview";
export const plans: Plan[] = [
  {
    id: "yearly",
    title: "Yearly",
    period: "year",
    price: "€59.99",
    priceValue: 59.99,
    introPrice: "€11.99",
    introValue: 11.99,
  },
  {
    id: "monthly",
    title: "Monthly",
    period: "month",
    price: "€9.99",
    priceValue: 9.99,
  },
];
export const yearly = plans[0];
export const monthly = plans[1];
export const welcomeDiscount = Math.round(
  (1 - (yearly.introValue ?? yearly.priceValue) / yearly.priceValue) * 100,
);
export const perMonth = (value: number) =>
  "€" + (Math.floor((value / 12) * 100) / 100).toFixed(2);
export const savingsVsMonthly = Math.round(
  (1 - yearly.priceValue / (monthly.priceValue * 12)) * 100,
);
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
    title: "Your personal plan",
    body: "Calorie and protein goals with recipes that fit what you have.",
  },
] as const;
