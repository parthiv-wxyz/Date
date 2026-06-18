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

4. Run the app:

   ```bash
   npm run start
   ```

5. Apply `supabase/schema.sql` in the Supabase SQL editor.

## Linux Notes

Use a current Node.js LTS release and npm. The project commands are standard Linux shell commands:

```bash
npm install
npx expo install --fix
npm run typecheck
npm start
```

For Android development, install Android Studio, the Android SDK, and configure `ANDROID_HOME`. Expo's web target can run directly with `npm run web`.

The app includes demo data, so it can be explored before Supabase is configured. Supabase auth automatically activates when `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` are present.

## Product Notes

Campus Spark borrows proven patterns from modern dating apps while adapting them for students:

- Tinder-style mutual matching before messages.
- Hinge-style profile prompts and profile-specific openers.
- Bumble-style verification and safety controls.
- Newer AI-assisted dating trends represented as conversation suggestions and compatibility signals.

For production, the next backend step is to replace local demo state with Supabase queries, subscriptions for messages, and storage uploads for profile photos.
