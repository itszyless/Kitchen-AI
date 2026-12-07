import { Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";

/**
 * Apple Health (iOS) and Health Connect (Android) boundary.
 *
 * The native modules are not installed yet: they need a development build and
 * cannot run in Expo Go or on the web. Planned adapters:
 * - iOS: @kingstinct/react-native-healthkit with the HealthKit entitlement and
 *   NSHealthShareUsageDescription / NSHealthUpdateUsageDescription strings.
 * - Android: react-native-health-connect with the Health Connect permissions
 *   (Nutrition write, ActiveCaloriesBurned read, Weight read) and its config plugin.
 * Until then every call reports "unavailable" and the app keeps working.
 */
export type HealthPermission = "writeNutrition" | "readActiveEnergy" | "readWeight";
export const healthPermissions: HealthPermission[] = [
  "writeNutrition",
  "readActiveEnergy",
  "readWeight",
];
export const healthName =
  Platform.OS === "android" ? "Health Connect" : "Apple Health";

export type HealthStatus =
  | { available: true }
  | { available: false; reason: string };

export function healthStatus(): HealthStatus {
  if (Platform.OS === "web")
    return { available: false, reason: "Health isn’t available on the web." };
  if (Constants.executionEnvironment === ExecutionEnvironment.StoreClient)
    return {
      available: false,
      reason: `${healthName} needs the installed Kitchen AI app, not Expo Go.`,
    };
  return {
    available: false,
    reason: `${healthName} support arrives in the next app build.`,
  };
}
export async function requestHealth(): Promise<HealthStatus> {
  return healthStatus();
}
/** Active energy burned today in kcal, or null when unknown. */
export async function activeEnergyToday(): Promise<number | null> {
  return null;
}
export async function latestWeightKg(): Promise<number | null> {
  return null;
}
export async function saveMeal(entry: {
  kcal: number;
  protein: number;
  name: string;
  date: Date;
}): Promise<boolean> {
  void entry;
  return false;
}
