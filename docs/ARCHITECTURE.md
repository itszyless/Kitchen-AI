# Kitchen AI architecture

Kitchen AI is an Expo / React Native application for iOS, Android and the web. Expo Router owns navigation; its headless tabs provide the custom tab bar, sidebar and scan action. Native folders are generated using Expo Continuous Native Generation.

## Boundaries

- src/app: route composition and screen state.
- src/components: reusable visual controls and recipe cards.
- src/theme: light/dark palette, design tokens, fonts and layout breakpoints.
- src/domain: types, quantity matching, exclusions, substitutions, goals, recipe library logic.
- src/data: original recipes, ingredient catalog, everyday foods and the generated recipe library files.
- src/i18n: English source copy, 29 dictionaries and locale-aware formatting.
- src/state: Zustand with versioned AsyncStorage persistence. Guest progress survives closing the app.
- src/services: Supabase client, AI requests, product search and notifications.
- supabase: migrations, Edge Functions and database tests.
- public: web manifest, icons, social preview and hosting rules.

## Current behavior

Pantry, preferences, saves, shopping, diary, diamonds and cooking counts are stored on the device. No account is needed for them. AI features require an account and go through the `kitchen-ai` Edge Function, which validates the user and enforces limits. Photos are resized before upload and are not stored. Products come from Open Food Facts. Recipe photos are remote and cached by expo-image; offline image availability is not guaranteed.

Nutrition values are estimates. There are no ratings or popularity figures presented as real engagement.

## Loading and performance

- Routes are split into separate web bundles (`asyncRoutes` in `app.json`).
- The 790 community recipes ship as three generated files: a small index for lists, foods for matching and search, and methods for recipe pages. `src/state/library.ts` loads each when first needed. After changing recipe source data, run `npm run build:library`; `tests/library-data.test.ts` fails if the files are out of date.
- Only the active language dictionary is loaded.
- `metro.config.js` and `babel.config.js` hold the bundling adjustments for the web build.

## Cloud sync is not implemented

The local store is not a cloud-sync implementation. A future version needs repository operations, an idempotent guest import, and an outbox with operation IDs and conflict checks. Guest progress must be kept until the server confirms the import. Never put service-role or AI-provider keys in EXPO_PUBLIC variables.

## Security and moderation

Database policies restrict private tables to their owner. Catalog writes are server-only. Community clients may submit drafts/pending recipes; only a trusted moderation service may publish. Published recipes must be returned to draft before authors edit ingredients. Reports are private; quotas and abuse rate limits still need the server layer.

Scan-image storage is private and path-scoped to the authenticated user. A 24-hour metadata expiry is recorded, but an actual object cleanup job must be deployed and tested before uploads are enabled. Account deletion must remove Storage objects as well as the auth user; foreign-key cascades alone do not delete files.

## Release blockers

See [RELEASE.md](RELEASE.md) for the current list.
