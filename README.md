# NEXORA Releases

Discover, like and (later) play games published from NEXORA Studio.

- `web/` React app. `android/` WebView shell. `supabase/` database schema.
- Android APK: GitHub → Actions → Android Build → artifact.
- The Supabase publishable key in `web/src/supabase.ts` is meant to be public. Access is
  controlled by the database rules. Never add a secret or service_role key to this repository.

## Status
Working: sign-up, sign-in, profile, catalog, search, categories, game details, likes.
Not built yet: publishing from Studio, playing, avatars, developer dashboard.
- Database schema: Supabase project `nexora-releases`, migration `releases_core_schema`.
