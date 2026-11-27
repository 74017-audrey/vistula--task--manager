# Task Manager

A static task manager that uses the Supabase REST API for persistent task storage. The demonstration table is intentionally public and should contain test data only.

## Configure Supabase

1. Create a separate Supabase project for this demonstration.
2. Run `supabase.sql` in the project SQL editor to create the `tasks` table and its public Row Level Security policies.
3. Copy the project URL and **publishable** API key into `supabaseUrl` and `supabasePublishableKey` in `config.json`. Do not put a service role key or database password in frontend files.
4. Serve this directory with a local static web server and open `index.html`. The browser must be able to fetch `config.json`; opening the HTML directly as a `file://` URL is not supported.

The app loads all tasks, fetches an individual task when editing, and uses REST `POST`, `PATCH`, and `DELETE` requests. Updates and changes to completion status are saved in Supabase and remain available after refreshing.
