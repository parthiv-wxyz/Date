# Campus Spark

A React Native dating app prototype for college students, built with Expo and designed for Supabase.

## Features

- College-email login flow with Supabase OTP support.
- Student profile details: college, major, year, bio, interests, prompts, photos, verification state, and visibility controls.
- Interest-based compatibility score with highlighted shared interests.
- Double opt-in matching: students can chat only after a mutual like.
- Match inbox and real-time-ready chat UI.
- Profile-specific conversation tips inspired by prompt-first dating apps.
- Safety-first student features: photo verification, reporting, blocking-ready schema, college-only discovery, and profile pause controls.
- Supabase SQL schema with row-level security policies and a trigger that creates matches after mutual likes.

## Requirements

- A current Node.js LTS release with npm.
- The current Expo Go app for Expo SDK 54, or an Android/iOS development build.
- A Supabase project for authentication, database, and realtime chat.

## Getting Started

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create your local environment file:

   ```bash
   cp .env.example .env
   ```

3. Add your Supabase project values to `.env`.

4. Validate the project:

   ```bash
   npx expo install --fix
   npm run doctor
   npm run typecheck
   ```

5. Apply `supabase/schema.sql` in the Supabase SQL editor.

6. Start Metro for Expo Go:

   ```bash
   npm run start:tunnel
   ```

For Android development, install Android Studio, the Android SDK, and configure `ANDROID_HOME`. Expo's web target can run directly with `npm run web`.

### Expo Go cannot download the update

If Expo Go is unable to reach a Linux, VM, or WSL development server, start Metro through an Expo tunnel:

```bash
npm run start:tunnel
```

Keep the terminal running, update Expo Go from the Play Store, and scan the new QR code. Disable VPN/proxy software on both devices while testing. The tunnel command clears Metro's cache automatically.

If dependencies were previously installed for an older Expo SDK, rebuild them first:

```bash
rm -rf node_modules package-lock.json .expo
npm install
npx expo install --fix
```

Do not run `npm audit fix` or `npm audit fix --force`. npm's generic remediation can install a second React Native runtime or replace Expo with an incompatible SDK. Use `npm run audit:report` for reporting, and use `npm run doctor` plus `npx expo install --fix` as the native dependency authority.

## Database Types

`src/database.types.ts` mirrors `supabase/schema.sql`. After changing a deployed schema, regenerate it with the Supabase CLI and then run the typechecker:

```bash
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/database.types.ts
npm run typecheck
```

The app includes demo data, so it can be explored before Supabase is configured. Supabase auth automatically activates when `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are present.

## Product Notes

Campus Spark borrows proven patterns from modern dating apps while adapting them for students:

- Tinder-style mutual matching before messages.
- Hinge-style profile prompts and profile-specific openers.
- Bumble-style verification and safety controls.
- Newer AI-assisted dating trends represented as conversation suggestions and compatibility signals.

For production, the next backend step is to replace local demo state with Supabase queries, subscriptions for messages, and storage uploads for profile photos.
