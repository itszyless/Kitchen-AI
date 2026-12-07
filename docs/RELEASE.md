# Release checklist

This working version is for development. Complete this checklist before store submission.

- [ ] Purchase the appropriate TheMealDB license and verify recipe and image usage rights before publishing. Decision recorded on 12 September 2026: keep the current 790 recipes for development and purchase the license at launch.
- [ ] Review Open Food Facts attribution and data licensing requirements.
- [ ] Complete Google provider configuration and test authentication on real devices.
- [x] Implement account deletion (Settings → Delete account, `delete-account` Edge Function).
- [x] Privacy policy, terms, imprint and account deletion page in English and German (`docs/legal/`), linked in the app via `src/lib/legal.ts`.
- [ ] Replace `[contact email]` / `[E-Mail-Adresse]` in `docs/legal/` with a public contact address.
- [ ] Enable GitHub Pages: repository Settings → Pages → Deploy from a branch → `main` / `docs`. Check https://itszyless.github.io/Kitchen-AI/legal/.
- [ ] Accept the Supabase DPA (Dashboard → Organization → Legal documents) and keep a copy of Groq's data processing addendum.
- [ ] Before selling Plus: check whether a trade licence (Gewerbe) and tax registration are needed in Austria, and add the details to the imprint. Have the legal texts reviewed (for example by the WKO or a lawyer).
- [x] iOS privacy manifest reasons in `app.json` (aggregated from installed packages; re-check after adding native libraries).
- [ ] Complete account-scoped storage and cloud synchronization.
- [ ] Test camera permissions, barcode capture and photo recognition on iPhone and Android.
- [ ] Review allergy handling, dietary metadata and translation coverage.
- [ ] Verify small and large phones in light and dark mode.
- [ ] Keep all features free until billing is deliberately implemented and tested.
- [ ] Run type, lint, unit and database policy checks.
- [ ] Review credentials, signing, dependency licenses and production configuration.

Apple sign-in and paid subscriptions are deferred. Passing development tests does not mean this checklist is complete.

## Brand asset checks

Verify SF Pro font licensing for the intended distribution platforms before release. The provided iOS light and dark app icons follow system appearance in native builds. Changing the home-screen icon from an in-app theme toggle and Android alternate launcher icons are not implemented. Expo Go retains its own initial launch UI. Usernames are display names stored in account metadata, not unique community handles.
