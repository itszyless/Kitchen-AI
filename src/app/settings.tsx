import { resolveAllergy } from "@/lib/food-terms";
import { AllergyNote } from "@/components/AllergyNote";
import { PropsWithChildren, useState } from "react";
import { Platform, View } from "react-native";
import Constants from "expo-constants";
import {
  BellRing,
  Languages,
  Target,
  UserPen,
  Vibrate,
} from "lucide-react-native";
import { router } from "expo-router";
import {
  Screen,
  Back,
  T,
  Row,
  Chip,
  SearchBar,
  Button,
  Group,
  ListRow,
  Segmented,
  Toggle,
  DANGER,
} from "@/components/ui";
import { LanguagePicker } from "@/components/LanguagePicker";
import { CountryPicker } from "@/components/country-picker";
import { NotificationSwitch } from "@/components/notification-switch";
import { useCook } from "@/state/store";
import { useTheme } from "@/theme/useTheme";
import { useTranslate } from "@/i18n";
import { allergens } from "@/domain/types";
import { otherAllergies, allergySearchTerms } from "@/data/foodPreferences";
import { normalize } from "@/domain/matching";
import { useAuth } from "@/services/supabase/AuthProvider";
import { supabase } from "@/services/supabase/client";
import { openLegal } from "@/lib/legal";
import { supportsTimerNotifications } from "@/services/timer-notifications";
export default function Settings() {
  const [allergyQuery, setAllergyQuery] = useState("");
  const [message, setMessage] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmSignOut, setConfirmSignOut] = useState(false);
  const t = useTranslate();
  const { session } = useAuth();
  const p = useCook((s) => s.preferences);
  const update = useCook((s) => s.updatePreferences);
  const theme = useCook((s) => s.theme);
  const setTheme = useCook((s) => s.setTheme);
  const units = useCook((s) => s.units);
  const setUnits = useCook((s) => s.setUnits);
  const c = useTheme();
  const themes = [
    { value: "light", label: "Light" },
    { value: "dark", label: "Dark" },
    { value: "system", label: "System" },
  ] as const;
  return (
    <Screen style={{ gap: 26 }}>
      <Back title="Settings" />
      <Group title="Account">
        {session ? (
          <ListRow
            icon={UserPen}
            title="Edit profile"
            onPress={() => router.push("/edit-profile")}
          />
        ) : (
          <ListRow
            icon={UserPen}
            title="Sign in or create an account"
            onPress={() => router.push("/auth")}
          />
        )}
        <ListRow
          icon={Target}
          title="Daily goal"
          onPress={() =>
            router.push({ pathname: "/setup", params: { edit: "1" } })
          }
        />
      </Group>
      <Group title="Preferences">
        <ListRow
          icon={Languages}
          title="Language"
          right={<LanguagePicker compact />}
        />
        <NotificationSwitch />
        {supportsTimerNotifications ? (
          <ListRow
            icon={BellRing}
            title="Notification options"
            onPress={() => router.push("/notifications")}
          />
        ) : null}
        {Platform.OS === "web" ? null : (
          <ListRow
            icon={Vibrate}
            title="Vibration feedback"
            right={
              <Toggle
                label="Vibration feedback"
                value={p.hapticsEnabled !== false}
                onChange={(hapticsEnabled) => update({ hapticsEnabled })}
              />
            }
          />
        )}
      </Group>
      <Section title="Appearance">
        <Segmented
          label="Appearance"
          options={themes}
          value={theme}
          onChange={setTheme}
        />
      </Section>
      <Section title="Units">
        <Segmented
          label="Units"
          options={[
            { value: "metric", label: "Metric" },
            { value: "imperial", label: "Imperial" },
          ]}
          value={units}
          onChange={setUnits}
        />
      </Section>
      <Section title="Country & product region">
        <CountryPicker
          value={p.country}
          onChange={(country) => update({ country })}
        />
      </Section>
      <Section title="Food preferences">
        <Segmented
          label="Food preferences"
          options={[
            { value: "Anything", label: "Anything" },
            { value: "Vegetarian", label: "Vegetarian" },
            { value: "Vegan", label: "Vegan" },
          ]}
          value={p.diet}
          onChange={(diet) => update({ diet })}
        />
      </Section>
      <Section title="Excluded allergens">
        <SearchBar
          accessibilityLabel="Search allergies"
          placeholder="Search allergies"
          value={allergyQuery}
          onChangeText={setAllergyQuery}
        />
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {allergens
            .filter((a) =>
              normalize(
                a + " " + t(a) + " " + (allergySearchTerms[a] ?? ""),
              ).includes(normalize(allergyQuery)),
            )
            .map((a) => (
              <Chip
                key={a}
                label={a}
                selected={p.allergies.includes(a)}
                onPress={() =>
                  update({
                    allergies: p.allergies.includes(a)
                      ? p.allergies.filter((x) => x !== a)
                      : [...p.allergies, a],
                  })
                }
              />
            ))}
        </View>
        <Row style={{ flexWrap: "wrap" }}>
          {[
            ...new Set([
              ...(allergyQuery.trim() ? otherAllergies : []),
              ...(p.customAllergies ?? []),
            ]),
          ]
            .filter((a) =>
              normalize(a + " " + t(a)).includes(normalize(allergyQuery)),
            )
            .map((a) => (
              <Chip
                key={a}
                label={a}
                selected={(p.customAllergies ?? []).includes(a)}
                onPress={() =>
                  update({
                    customAllergies: (p.customAllergies ?? []).includes(a)
                      ? p.customAllergies?.filter((x) => x !== a)
                      : [...(p.customAllergies ?? []), a],
                  })
                }
              />
            ))}
        </Row>
        {allergyQuery.trim().length >= 2 ? (
          <Button
            secondary
            label="Add custom allergy"
            onPress={() => {
              const name = resolveAllergy(allergyQuery, t);
              const listed = allergens.find((a) => a === name);
              update(
                listed
                  ? { allergies: [...new Set([...p.allergies, listed])] }
                  : {
                      customAllergies: [
                        ...new Set([...(p.customAllergies ?? []), name]),
                      ],
                    },
              );
              setAllergyQuery("");
            }}
          />
        ) : null}
        <AllergyNote names={p.customAllergies} />
        <T size={13} muted>
          Always verify labels and cross-contact risks. Kitchen AI is not a
          substitute for checking food safety yourself.
        </T>
      </Section>
      <Group
        title="Profile visibility"
        note="Your profile is only visible to you."
      >
        {(
          [
            ["showCountry", "Show country"],
            ["showDiet", "Show food preferences"],
            ["showAllergies", "Show allergies"],
          ] as const
        ).map(([key, label]) => (
          <ListRow
            key={key}
            title={label}
            right={
              <Toggle
                label={label}
                value={p[key] === true}
                onChange={(value) => update({ [key]: value })}
              />
            }
          />
        ))}
      </Group>
      <Group title="Legal">
        <ListRow title="Terms of Use" onPress={() => openLegal("terms")} />
        <ListRow title="Privacy Policy" onPress={() => openLegal("privacy")} />
        <ListRow title="Imprint" onPress={() => openLegal("imprint")} />
      </Group>
      {session ? (
        <View style={{ gap: 10 }}>
          {confirmSignOut ? (
            <View
              style={{
                gap: 10,
                padding: 18,
                borderRadius: 20,
                backgroundColor: c.surface,
              }}
            >
              <T bold>Sign out of Kitchen AI?</T>
              <T size={13} muted>
                Your saved recipes, pantry and diary stay on this device. Sign
                in again anytime to use AI features.
              </T>
              <Button
                label="Sign out"
                onPress={() => {
                  void supabase?.auth
                    .signOut()
                    .then(({ error }) => {
                      if (error) setMessage(error.message);
                      else router.replace("/profile");
                    })
                    .catch(() => setMessage("Could not sign out. Try again."));
                }}
              />
              <Button
                secondary
                label="Cancel"
                onPress={() => setConfirmSignOut(false)}
              />
            </View>
          ) : (
            <Button
              secondary
              label="Sign out"
              onPress={() => {
                setConfirmDelete(false);
                setConfirmSignOut(true);
              }}
            />
          )}
          {confirmDelete ? (
            <View
              style={{
                gap: 10,
                padding: 18,
                borderRadius: 20,
                backgroundColor: c.surface,
                borderWidth: 1.5,
                borderColor: DANGER,
              }}
            >
              <T bold style={{ color: DANGER }}>
                Delete your account for good?
              </T>
              <T size={13} muted>
                Your account, username and everything saved with it on our
                server are deleted right away. This cannot be undone. Food,
                diary and goals stored only on this device stay until you delete
                the app or clear the site data.
              </T>
              <Button
                danger
                label={deleting ? "Deleting..." : "Delete my account"}
                disabled={deleting}
                onPress={() => {
                  if (!supabase) return;
                  setDeleting(true);
                  void supabase.functions
                    .invoke("delete-account", { body: {} })
                    .then(async ({ error }) => {
                      if (error) throw error;
                      await supabase?.auth.signOut({ scope: "local" });
                      router.replace("/profile");
                    })
                    .catch(() =>
                      setMessage(
                        "Your account could not be deleted. Try again.",
                      ),
                    )
                    .finally(() => setDeleting(false));
                }}
              />
              <Button
                secondary
                label="Keep my account"
                onPress={() => setConfirmDelete(false)}
              />
            </View>
          ) : (
            <Button
              danger
              secondary
              label="Delete account"
              onPress={() => {
                setConfirmSignOut(false);
                setConfirmDelete(true);
              }}
            />
          )}
        </View>
      ) : null}
      {message ? <T accessibilityRole="alert">{message}</T> : null}
      <T muted size={13} original style={{ textAlign: "center" }}>
        {`Kitchen AI ${Constants.expoConfig?.version ?? ""}`}
      </T>
    </Screen>
  );
}

function Section({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <View style={{ gap: 12 }}>
      <T
        muted
        size={14}
        accessibilityRole="header"
        style={{ fontWeight: "600", paddingHorizontal: 6 }}
      >
        {title}
      </T>
      {children}
    </View>
  );
}
