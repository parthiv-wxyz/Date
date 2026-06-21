# Spark

An open-to-everyone React Native dating app prototype, built with Expo SDK 54 and designed for Supabase.

---

## Features

- **Dual-Credential Verification**: Simultaneous validation of both email and phone number during account registration.
- **18+ Age Guard**: Mandatory Date of Birth (DOB) inputs on signup that verify the user is 18 years or older before proceeding.
- **Multi-Step Onboarding**: A setup wizard for new profiles to specify Name, Occupation (Workplace), Education (School), Bio, Interests, and Photos.
- **Realtime Messaging**: Live chat subscription updates using Supabase Realtime Channels.
- **Safety Blocks & Reports**: Flag inappropriate content from discover cards or block/report users from active chats, automatically syncing reports to the database and filtering unmatched users.
- **Interest Compatibility Score**: Realtime interest matching score calculation with highlighted shared interest tags.
- **Location integration**: Automatically requests foreground permissions and registers coordinates.
- **Supabase SQL Schema**: Complete table designs, triggers, indexes, and row-level security (RLS) policies.

---

## Requirements

- A current Node.js LTS release with npm.
- The current Expo Go app for Expo SDK 54, or an Android/iOS development build.
- A Supabase project for database, authentication, and realtime chat.

---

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

4. Apply `supabase/schema.sql` in the Supabase SQL editor.

5. Start Metro for Expo Go:
   ```bash
   npm run start:tunnel
   ```

---

## Diagnostics & Verification

To verify that the project is configured and compiling successfully, use the following commands:

### 1. TypeScript Code Compile Check
Runs the compiler check to verify there are no syntax, typing, or compilation errors:
```bash
node node_modules/typescript/bin/tsc --noEmit
```

### 2. Expo Diagnostics Check
Verifies native dependencies and diagnostics for configuration issues:
```bash
npx expo-doctor
```

### 3. Run Targets
Start Metro and run the client on different platforms:
- **Web target**: `npm run web`
- **Android target**: `npm run android`
- **iOS target**: `npm run ios`

---

## Database Types

`src/database.types.ts` mirrors `supabase/schema.sql`. After changing a deployed schema, regenerate it with the Supabase CLI:

```bash
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/database.types.ts
node node_modules/typescript/bin/tsc --noEmit
```

The app includes pre-loaded demo data, so it can be explored immediately before Supabase is configured.
