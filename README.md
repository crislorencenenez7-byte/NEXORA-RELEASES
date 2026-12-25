# NEXORA Releases

Discover, like and (later) play games published from NEXORA Studio.

- `web/` React app. `android/` WebView shell. `supabase/` database schema.
- Android APK: GitHub → Actions → Android Build → artifact.
- The Supabase publishable key in `web/src/supabase.ts` is meant to be public. Access is
  controlled by the database rules. Never add a secret or service_role key to this repository.

## Status
Working: username sign-up and sign-in, catalog, search, game pages, likes, report, playing games published from Studio.
Not built yet: avatars, thumbnails, password reset (there is no email).
The engine is taken from NEXORA-STUDIO at the commit pinned in the workflow.
