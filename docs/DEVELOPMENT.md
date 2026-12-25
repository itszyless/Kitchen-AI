# Kitchen AI for developers

This page holds the technical setup that used to live in the main README. The README now describes the app for people who would use it.

## Technology

| Area | Tools |
| --- | --- |
| Mobile interface | React Native, Expo SDK 57, Expo Router |
| Application code | TypeScript, React |
| State and storage | Zustand, AsyncStorage, SecureStore |
| Backend | Supabase Auth, PostgreSQL, Edge Functions |
| AI | Groq, accessed through a server-side function |
| Food data | Open Food Facts, TheMealDB |
| Quality checks | TypeScript, ESLint, Vitest, database policy tests |

## Run locally

Use Node.js 22.13 or later and an Expo Go version compatible with SDK 57.

```sh
npm ci
```

Copy `.env.example` to `.env`, then enter your own Supabase project URL and public publishable key. Authentication requires a configured Supabase project. Never add an AI key or a Supabase service-role key to an `EXPO_PUBLIC_` variable.

```sh
npm start
```

Scan the displayed QR code with your phone on the same network. For a browser preview:

```sh
npm run web
```

On Windows, `scripts/Start-KitchenAI.ps1` is available if Node needs the Windows trusted certificate roots. Run the script as a file, rather than pasting its contents into a terminal.

The SQL migrations and seed are in `supabase/`. Apply all migrations, including `202609160001_unique_usernames.sql`, and deploy `username-login` for username registration and sign-in. This password-authenticated endpoint uses `verify_jwt = false`, resolves email addresses only on the server, and rate-limits attempts. It requires the standard Supabase URL, anon key and service-role environment variables provided to Edge Functions. The `kitchen-ai` function needs a Groq API key: either the `GROQ_API_KEY` function secret, or a Supabase Vault secret named `groq_api_key` (`select vault.create_secret('<key>', 'groq_api_key');`), which it reads through `ai_provider_key()`, a function only the service role may call. The model defaults to `qwen/qwen3.8-27b` and can be overridden with `GROQ_MODEL`. Its handler validates the signed-in user and enforces usage limits. No hosted credentials are supplied in this repository.

### Native iOS build

With Xcode and CocoaPods installed, `npx expo run:ios` generates the `ios` folder, which is excluded from Git, and starts the app in a simulator. `plugins/withIosSceneLifecycle.js` adapts the generated project to the scene life cycle that iOS 27 requires. Expo SDK 58 includes this in its template, so remove the plugin when upgrading.

## Set up on another computer

Install Git and Node.js 22.13 or later, then clone this public repository.

```sh
git clone https://github.com/itszyless/Kitchen-AI.git
cd Kitchen-AI
npm ci
```

Copy `.env.example` to `.env` and fill in the Supabase URL and publishable key from your project dashboard. Keep private server secrets in Supabase, not on the laptop. Run `npm start` and scan the QR code, or press `w` for the browser preview.

## Configure Google sign-in for your own installation

1. Create your own Supabase project and apply the backend setup above.
2. In Google Cloud, configure Google Auth Platform branding and audience. Add test users if the consent screen is in testing mode.
3. Create a **Web application** OAuth client for the Supabase browser-based flow. Add `https://<your-project-ref>.supabase.co/auth/v1/callback` as an authorized redirect URI.
4. In Supabase Authentication → Sign In / Providers → Google, enable the provider and enter the Google client ID and client secret. Keep the secret in Supabase, never in the app, README or Git repository.
5. In Supabase Authentication → URL Configuration, add `kitchen-ai://**` and `cook://**` to the redirect URLs for native builds (Google sign-in and confirmation emails both return to `kitchen-ai://auth`; without these entries Supabase falls back to the Site URL, which defaults to `http://localhost:3000`, and the phone browser never returns to the app), and the exact browser callback used locally, such as `http://localhost:8083/auth`. Use your deployed HTTPS callback for a hosted web installation.
6. Test a complete sign-in, cancellation, return to the app and sign-out. Native OAuth testing requires a development build with the app's URL scheme; Expo Go is not the supported OAuth test environment. Development-build configuration is planned and is not included yet.

In Expo Go, Google sign-in displays an explanation before opening a browser; use email/password or guest access there. A redirect to `localhost` on a phone addresses the phone itself, not the development computer. Check the requested callback against Supabase's allowed redirect URLs when validating a development build.

The local `.env` needs only your Supabase URL and publishable key. Google client secrets, Apple signing keys, AI keys and Supabase service-role credentials must remain outside client bundles and source control. See the [Supabase Google guide](https://supabase.com/docs/guides/auth/social-login/auth-google) and [Expo authentication guide](https://docs.expo.dev/guides/authentication/).

## Checks

```sh
npm run check
npm run test:db
```

The first command runs TypeScript, lint and unit tests. With a web build running, `node scripts/check-ui.mjs` checks 17 guest flows in a browser (set `COOK_PREVIEW_URL` for another address and `CHROME_PATH` for a specific browser). Database tests use embedded PostgreSQL with authentication stand-ins. They do not replace tests against a deployed backend. An iOS JavaScript export also does not prove that native camera behavior or store signing works.

## Current limits

- Pantry and other kitchen state are stored on the device. Complete account-based cloud synchronization is unfinished.
- Google sign-in is enabled on the development backend; full device validation is pending. Independent deployments need their own credentials and redirect configuration. Apple sign-in is deferred.
- Kitchen AI Plus is included with every account. There is no billing code in the app.
- Apple Health and Health Connect are not integrated.
- Translation coverage and physical-device testing are still being improved.
- Imported recipes have limited verified dietary metadata, so preference filtering is conservative. Most imports also lack total cooking times. The “Under 20 min” filter includes only known totals below 20 minutes; verified source times are recorded in `src/data/recipeTimes.ts`. Unknown times are not guessed from the cooking instructions.
- Store submission remains release work.

## Publish the web app

```sh
npm run export
```

This writes a single-page app to `dist/`. `vercel.json` covers Vercel; `public/_redirects` and `public/_headers` cover Netlify and Cloudflare Pages. All unknown paths must serve `index.html`.

1. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (see `.env.example` for the exact names) in the hosting provider's build settings.
2. In Supabase Authentication, URL Configuration, set the Site URL to the public address and add `https://<your-domain>/auth` to the redirect URLs.
3. Social networks require an absolute preview image address: replace the `og:image` path in `public/index.html` with the full URL.

## Data and publishing

TheMealDB recipes are retained for development. **A suitable license must be purchased and its terms checked before publishing the app.** This was deliberately deferred until launch, and is recorded in the [release checklist](RELEASE.md).

Open Food Facts data and third-party assets retain their respective terms. See [third-party notices](../THIRD_PARTY_NOTICES.md). No license for original Kitchen AI code is granted by this README.

Local environment files, credentials, generated builds and QA account files are excluded from Git.

## Change history

### December 2026 redesign

Every screen was rebuilt on shared components, with floating navigation on phones, a sidebar and wide layouts on large screens, loading, empty and error states, and motion that respects the reduced motion setting. The preview welcome offer, wheel, sample prices, billing stubs and Health connection screen described in older entries below were removed; they remain in Git history.

The recipe library and languages load on demand, web fonts are compressed and routes are split, which reduced the initial web JavaScript from about 2.4 MB to between 0.6 and 0.9 MB compressed, depending on the page. Search now works in languages that do not use Latin letters. Allergen names were corrected in all languages, a custom allergy that cannot be matched shows a warning, and about 50 everyday foods can be logged offline. Weight-loss plans are not offered under 18 or below a BMI of 18.5.

### Version 0.4 (in progress)

The interface now uses the supplied outline/filled navigation icons, a compact header and a Monday-first cooking streak panel. Profile includes account editing, community recipe discovery and an honest Plus beta preview. Settings add searchable country/product-region selection, profile visibility controls and a Notifications switch. Password fields include visibility controls and the shared form layout adjusts for the iOS keyboard.

Onboarding now continues into a goal setup: goal, height, weight, target weight, activity and pace produce a daily calorie and protein goal (Mifflin-St Jeor with activity factors, a 1,200/1,500 kcal floor and an editable result). A Health connection screen follows; Apple Health and Health Connect adapters are planned but not installed, so it reports that a development build is required. The flow ends with a spin-to-reveal welcome offer (the same offer for everyone, worded as such) and a yearly-plan screen. Prices are labeled preview values from `src/services/billing.ts`; RevenueCat is not installed and `src/services/purchases.ts` never charges, so Plus stays free for accounts during the beta.

A local food diary on Home records calories and protein per meal, with recent foods for one-tap logging and a search field. Burned calories appear once Health data is available. Handwritten recipe values are per-serving estimates and this is not dietary advice.

Ingredient matching uses canonical food names (plurals, descriptors and regional names such as aubergine/eggplant are normalized, and basics like salt and oil are ignored), so scanned or typed pantry items can be matched against all 790 library recipes through the Discover "From my pantry" filter. The kitchen-ai Edge Function asks the vision model for a plain grocery name with each scanned item, uses a role-based substitution prompt, accepts shopping alternatives drawn from the library's most common ingredients, and supports separate `GROQ_VISION_MODEL` and `GROQ_TEXT_MODEL` secrets. Recognition quality still depends on the configured model and photo conditions.

The visual system follows a monochrome layout inspired by Cal AI: solid black pill buttons, outlined option cards and pill filters, a flat tab bar with a separate scan button, a weekly cooking strip and progress ring on Home, and a recipe detail sheet with calorie, protein and time cards. Calorie and protein values are shown only for the handwritten recipes that include them. Leaving onboarding, sign-in or a finished cooking session clears the earlier screens, so back gestures cannot return to them. Native appearance and keyboard behavior still require physical-device verification. Profile visibility choices are saved locally and default to hidden; public profiles and community publishing are not yet released. The verification badge means email verified. Future three-day subscription trials are reserved for the yearly plan only.

Native onboarding now includes an optional notification permission page and a five-second test alert, also accessible through Settings. Guided cooking timers schedule local notifications when permission is granted and notifications are enabled. Canceling a timer, finishing cooking or leaving its cooking screen cancels the pending alert. Local notifications are supported in Expo Go; permission and notification branding there belong to Expo Go. Browser timers remain foreground-only. Physical iPhone delivery validation is pending, and device notification/Focus settings can affect delivery. Paid subscriptions, discount offers and store review prompts remain deferred until an appropriate native build and store setup are available.

Version 0.3.0 introduces the Kitchen AI identity, supplied logo assets, SF Pro typography, a light default theme, refreshed onboarding, saved cooking goals, birthday selection and username setup. Google OAuth is enabled for the development backend; end-to-end device validation remains pending. Independent installations require their own provider configuration. Usernames are case-insensitively unique and support password sign-in alongside email addresses. Onboarding requires explicit answers and ends with optional account registration or guest access. Guests can browse recipes, manage their pantry and shopping list, and sign in or register later from Profile. AI scanning, substitutions and translation require an account. Email registration stays on a confirmation screen until the email is verified, then continues without re-entering credentials. Native authentication uses Expo Crypto for SHA-256 PKCE, and the date picker uses its current value/dismiss callbacks. New Google accounts complete username setup after authentication; existing accounts sign in directly.

### Version 0.2.0

Version 0.2.0 added 60-day food history with quick repeat, quantity sheets, read-only product identity, optional source nutrition, manual photo capture, automatic barcode scanning, swipe-to-delete shopping items with Undo, animated cooking steps and daily cooking streaks. Recipes now use food categories instead of a catch-all Community filter. Allergy search and custom exclusions are available in Settings.

Substitution requests include the full ingredient list and method. German explanations use the translation service. Free and Plus result limits are two and five; all current accounts retain free Plus access. This is an application-level limit, not a production billing entitlement.

Physical-device camera and gesture verification is still needed. AI quality depends on source data and provider availability; suggestions are not guaranteed to be suitable or allergy-safe.

## Languages and AI (December 2026)

Interface copy is English in the source. `scripts/extract-copy.mjs` collects every user-facing string (literals, JSX text, template literals and `+` concatenations become `{0}`-style keys). Each language has a dictionary in `src/i18n/<code>.json`, registered in `src/i18n/dictionaries.ts`; `src/i18n/languages.ts` lists names, flags and the order shown in the picker. The picker only offers languages that ship a dictionary. `translate()` matches exact keys first, then templates such as `{0} servings`; a template with a single literal word only accepts numeric slots, so sentences are never half translated. Missing keys fall back to English. The first launch picks the phone's language when it is supported.

The dictionaries were machine translated with an LLM in batches and should be reviewed by native speakers before launch. German keeps a few hand-written overrides.

The `kitchen-ai` edge function now accepts `translate` for every app language, `chef` (questions about a recipe or the current cooking step) and `create` (a recipe from pantry names and preferences). Text actions default to `openai/gpt-oss-120b` and vision actions to `qwen/qwen3.8-27b`; set `GROQ_TEXT_MODEL` or `GROQ_VISION_MODEL` to override. The client re-checks AI recipes with `foodFlags` on the English ingredient names the model returns, rejects results that conflict with allergies, dislikes or diet, and recalculates nutrition with `estimateRecipe` when at least 75% of the ingredients are recognised. AI recipes are stored only on the device (`cook-ai-recipes-v1`, at most 30).

Community recipes get servings and nutrition from `src/domain/nutrition-estimate.ts`, an offline food table, and step titles and timers from `src/data/recipeLibrary.ts`. All recipe sources share the `CookRecipe` shape in `src/domain/cook-recipe.ts`, which cooking mode (`/cook/[id]?src=catalog|library|ai`) consumes.
