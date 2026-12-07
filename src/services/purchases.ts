import { billingEnabled, Plan } from "./billing";

/**
 * Purchase boundary. Today this is a preview that never charges. When billing
 * launches, implement it with react-native-purchases (RevenueCat): load the
 * current offering for localized prices and intro eligibility, purchase the
 * package, then grant access from the "cook_pro" entitlement.
 */
export type PurchaseResult =
  | { status: "purchased" }
  | { status: "cancelled" }
  | { status: "unavailable"; message: string };

export async function purchase(plan: Plan): Promise<PurchaseResult> {
  void plan;
  if (!billingEnabled)
    return {
      status: "unavailable",
      message:
        "Purchases aren’t live yet. Plus is free for accounts during the beta.",
    };
  return { status: "unavailable", message: "Store connection is not set up." };
}
export async function restorePurchases(): Promise<PurchaseResult> {
  return purchase({} as Plan);
}
