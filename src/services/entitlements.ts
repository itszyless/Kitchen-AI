export interface Entitlements {
  advancedScanning: boolean;
  mealPlanning: boolean;
}
export const entitlements: Entitlements = {
  advancedScanning: true,
  mealPlanning: true,
};
export const membership = {
  /** Every signed-in account has Plus today. There is no billing in this build. */
  mode: "included" as const,
  label: "Kitchen AI Plus",
};
export type Retailer = {
  id: string;
  name: string;
  countries: string[];
  affiliate: boolean;
  url: string;
};
export const retailers: Retailer[] = [];

// Replace this source with verified store entitlements if billing is introduced.
export const substitutionLimit = (plus = membership.mode === "included") =>
  plus ? 5 : 2;
