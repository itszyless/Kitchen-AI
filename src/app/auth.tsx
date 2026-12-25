import { useEffect, useState } from "react";
import { Redirect, useLocalSearchParams } from "expo-router";
import { goBack, goHome } from "@/lib/nav";
import { View, Pressable, Platform } from "react-native";
import Constants, { ExecutionEnvironment } from "expo-constants";
import { ArrowLeft } from "lucide-react-native";
import * as WebBrowser from "expo-web-browser";
import * as Linking from "expo-linking";
import {
  Screen,
  T,
  Button,
  Field,
  IconButton,
  Row,
  Loading,
  Toggle,
} from "@/components/ui";
import { LanguagePicker } from "@/components/LanguagePicker";
import { GoogleButton } from "@/components/GoogleButton";
import { supabase } from "@/services/supabase/client";
import { callbackParams, completeSignIn } from "@/services/supabase/callback";
import { useAuth } from "@/services/supabase/AuthProvider";
import { useCook } from "@/state/store";
import { needsSocialUsername, validUsername } from "@/domain/account";
import { useTheme } from "@/theme/useTheme";
import { useAcquisition } from "@/services/acquisition";
import { openLegal } from "@/lib/legal";

WebBrowser.maybeCompleteAuthSession();

/**
 * Where Google and confirmation emails send people back to. Supabase must
 * list it under Redirect URLs, otherwise it uses the project's Site URL.
 */
const returnAddress = () =>
  Platform.OS === "web"
    ? window.location.origin + "/auth"
    : Linking.createURL("auth", { scheme: "kitchen-ai" });

export default function Auth() {
  const { session, ready } = useAuth();
  const {
    mode,
    code: linkCode,
    error_description: linkError,
  } = useLocalSearchParams<{
    mode?: string;
    code?: string;
    error_description?: string;
  }>();
  const [register, setRegister] = useState(mode === "register");
  const [identifier, setIdentifier] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [confirmation, setConfirmation] = useState(false);
  const c = useTheme();
  const consent = useAcquisition((s) => s.consent);
  const setConsent = useAcquisition((s) => s.setConsent);
  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (error) {
      setMessage(
        error instanceof Error
          ? error.message
          : "Sign-in failed. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  };
  // A confirmation email opens the app here. On web the client does this itself.
  useEffect(() => {
    if (Platform.OS === "web" || (!linkCode && !linkError)) return;
    let active = true;
    completeSignIn({ code: linkCode, error_description: linkError }).catch(
      (error: unknown) => {
        if (active)
          setMessage(
            error instanceof Error
              ? error.message
              : "Sign-in failed. Please try again.",
          );
      },
    );
    return () => {
      active = false;
    };
  }, [linkCode, linkError]);
  if (!ready) return <Loading />;
  if (session && !busy)
    return (
      <Redirect href={needsSocialUsername(session.user) ? "/username" : "/"} />
    );
  const enter = () => useCook.getState().finishOnboarding();
  const social = () =>
    run(async () => {
      if (
        Platform.OS !== "web" &&
        Constants.executionEnvironment === ExecutionEnvironment.StoreClient
      )
        throw new Error(
          "Sign-in is unavailable right now. Please try again later.",
        );
      if (!supabase)
        throw new Error(
          "Sign-in is unavailable right now. Please try again later.",
        );
      const redirectTo = returnAddress();
      const settings = await fetch(
        `${process.env.EXPO_PUBLIC_SUPABASE_URL}/auth/v1/settings`,
        {
          headers: {
            apikey: process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "",
          },
        },
      );
      if (!settings.ok)
        throw new Error("Could not check Google sign-in. Please try again.");
      const providers = await settings.json();
      if (!providers.external?.google)
        throw new Error(
          "Sign-in is unavailable right now. Please try again later.",
        );
      if (Platform.OS === "web") {
        // The whole page goes to Google and returns here. The client then
        // finishes the sign-in from the address (see client.ts).
        const { error } = await supabase.auth.signInWithOAuth({
          provider: "google",
          options: { redirectTo },
        });
        if (error) throw error;
        await new Promise(() => {});
      }
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo, skipBrowserRedirect: true },
      });
      if (error)
        throw new Error(
          error.message.includes("provider")
            ? "Sign-in is unavailable right now. Please try again later."
            : error.message,
        );
      if (!data.url)
        throw new Error("The sign-in provider did not return a login page.");
      const result = await WebBrowser.openAuthSessionAsync(
        data.url,
        redirectTo,
      );
      if (result.type !== "success") {
        // On Android the browser stays open when Supabase does not accept
        // the app's return address, and closing it looks like a cancel.
        if (Platform.OS === "android")
          throw new Error("Sign-in was not completed.");
        return;
      }
      await completeSignIn(callbackParams(result.url));
      enter();
    });
  const submit = () =>
    run(async () => {
      if (!supabase)
        throw new Error(
          "Sign-in is unavailable right now. Please try again later.",
        );
      if (register) {
        const { data: available, error: checkError } = await supabase.rpc(
          "username_available",
          { requested: username.trim() },
        );
        if (checkError)
          throw new Error("Could not check your username. Please try again.");
        if (!available)
          throw new Error("That username is already taken. Choose another.");
        const { data, error } = await supabase.auth.signUp({
          email: identifier.trim(),
          password,
          options: {
            data: { username: username.trim() },
            emailRedirectTo: returnAddress(),
          },
        });
        if (error)
          throw new Error(
            error.message.includes("Database error")
              ? "Could not create the account. Your username may have just been taken; choose another and retry."
              : error.message,
          );
        if (data.session) enter();
        else {
          setConfirmation(true);
          setMessage(
            "Check your email to confirm your account, then tap below to continue. Your details are already filled in.",
          );
        }
      } else if (identifier.includes("@")) {
        const { error } = await supabase.auth.signInWithPassword({
          email: identifier.trim(),
          password,
        });
        if (error)
          throw new Error(
            "Could not sign in. Check your email or username and password.",
          );
        enter();
      } else {
        const { data, error } = await supabase.functions.invoke(
          "username-login",
          { body: { username: identifier.trim(), password } },
        );
        if (error || !data?.access_token || !data?.refresh_token)
          throw new Error(
            "Could not sign in. Check your email or username and password, or try your email address.",
          );
        const { error: sessionError } = await supabase.auth.setSession(data);
        if (sessionError) throw sessionError;
        enter();
      }
    });
  const valid = register
    ? validUsername(username.trim()) &&
      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier.trim()) &&
      password.length >= 8
    : Boolean(identifier.trim()) && password.length > 0;
  return (
    <Screen style={{ flexGrow: 1, gap: 22 }}>
      <Row style={{ justifyContent: "space-between" }}>
        <IconButton
          icon={ArrowLeft}
          label="Back"
          onPress={() =>
            goBack(useCook.getState().onboarded ? "/" : "/onboarding")
          }
        />
        <LanguagePicker compact />
      </Row>
      <T bold size={34}>
        {confirmation
          ? "Check your email"
          : register
            ? "Create your account"
            : "Welcome back."}
      </T>
      <T muted>
        {register
          ? "Save your preferences and make this kitchen yours."
          : "Sign in to your Kitchen AI account."}
      </T>
      {confirmation ? (
        <View style={{ gap: 16 }}>
          <T>
            We sent a confirmation link to {identifier.trim()}. Open it, then
            return here.
          </T>
          {message ? <T accessibilityRole="alert">{message}</T> : null}
          <Button
            label={busy ? "Please wait…" : "I've confirmed my email"}
            disabled={busy}
            onPress={() =>
              void run(async () => {
                if (!supabase) throw new Error("Sign-in is unavailable.");
                const { error } = await supabase.auth.signInWithPassword({
                  email: identifier.trim(),
                  password,
                });
                if (error)
                  throw new Error(
                    "Please confirm the email first, then try again.",
                  );
                enter();
              })
            }
          />
          <Button
            secondary
            label="Resend confirmation email"
            disabled={busy}
            onPress={() =>
              void run(async () => {
                if (!supabase) throw new Error("Sign-in is unavailable.");
                const { error } = await supabase.auth.resend({
                  type: "signup",
                  email: identifier.trim(),
                  options: { emailRedirectTo: returnAddress() },
                });
                if (error) throw error;
                setMessage(
                  "Confirmation email sent. Check your inbox and spam folder.",
                );
              })
            }
          />
        </View>
      ) : (
        <>
          <View style={{ gap: 14, paddingTop: 4 }}>
            {register ? (
              <>
                <Field
                  accessibilityLabel="Username"
                  placeholder="Username"
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={20}
                />
                <T muted size={13}>
                  Use 3-20 characters. Letters, numbers and underscores allowed.
                </T>
              </>
            ) : null}
            <Field
              accessibilityLabel={
                register ? "Email address" : "Username or email"
              }
              placeholder={register ? "Email address" : "Username or email"}
              value={identifier}
              onChangeText={setIdentifier}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType={register ? "email-address" : "default"}
              autoComplete={register ? "email" : "username"}
            />
            <Field
              accessibilityLabel="Password"
              placeholder={
                register ? "Password (at least 8 characters)" : "Password"
              }
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              autoCapitalize="none"
              autoComplete={register ? "new-password" : "current-password"}
              onSubmitEditing={() => {
                if (valid && !busy) void submit();
              }}
            />
            {message ? (
              <T accessibilityRole="alert" selectable>
                {message}
              </T>
            ) : null}
            <Button
              label={
                busy ? "Please wait…" : register ? "Create account" : "Sign in"
              }
              disabled={busy || !valid}
              onPress={() => void submit()}
            />
          </View>
          <Row>
            <View style={{ flex: 1, height: 1, backgroundColor: c.border }} />
            <T muted size={14}>
              OR
            </T>
            <View style={{ flex: 1, height: 1, backgroundColor: c.border }} />
          </Row>
          <GoogleButton disabled={busy} onPress={() => void social()} />
          <Row style={{ alignItems: "flex-start", gap: 12 }}>
            <T size={13} muted style={{ flex: 1 }}>
              Save my setup answers with my account, including allergies, weight
              and goal. They are health data; I can withdraw this by deleting my
              account. Optional.
            </T>
            <Toggle
              label="Save my setup answers with my account"
              value={consent}
              onChange={setConsent}
            />
          </Row>
          <T size={12} muted style={{ textAlign: "center" }}>
            By continuing you accept the Terms of Use and the Privacy Policy.
          </T>
          <Row style={{ justifyContent: "center", gap: 20 }}>
            <T
              size={13}
              bold
              accessibilityRole="link"
              onPress={() => openLegal("terms")}
            >
              Terms of Use
            </T>
            <T
              size={13}
              bold
              accessibilityRole="link"
              onPress={() => openLegal("privacy")}
            >
              Privacy Policy
            </T>
          </Row>
        </>
      )}
      <Pressable
        accessibilityRole="button"
        disabled={busy}
        onPress={() => {
          setMessage("");
          setConfirmation(false);
          setRegister(!register);
        }}
        style={{ minHeight: 44, justifyContent: "center" }}
      >
        <T size={14} style={{ textAlign: "center" }}>
          {register ? "Already have an account? " : "New to Kitchen AI? "}
          <T size={14} bold>
            {register ? "Sign in" : "Create account"}
          </T>
        </T>
      </Pressable>
      <Button
        secondary
        label="Continue as guest"
        disabled={busy}
        onPress={() => {
          enter();
          goHome();
        }}
      />
    </Screen>
  );
}
