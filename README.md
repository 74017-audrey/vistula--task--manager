# Task Manager

A completed, responsive task manager built with HTML, CSS, and JavaScript. Tasks are managed through the Supabase REST API and include a title, optional description, and completion status. Users can create, view, edit, complete or reopen, and delete tasks. Changes are saved to the database and persist after refreshing the page.

The page displays Vistula student ID **74017**.

## Supabase setup

The app is ready to connect to a Supabase project. The project URL and publishable API key must be configured before running it:

1. Use a separate Supabase project containing demonstration/test data only.
2. Run `supabase.sql` in the Supabase SQL editor. It creates the `tasks` table and configures public Row Level Security policies for the required CRUD operations.
3. Add the project URL and **publishable** API key to `supabaseUrl` and `supabasePublishableKey` in `config.json`. Keep service role keys and database passwords out of frontend code.
4. Serve the project directory with a local static web server and open `index.html`. The app fetches `config.json`, so it cannot be opened directly using a `file://` URL.

The config table name is `tasks`. The project credentials are intentionally not included in this repository.

## Team Collaboration
My contribution to my partner's repository :https://github.com/Emmanuel-73942/Vistula-task-manager-/pull/1

My partner's contribution to my repository :https://github.com/Emmanuel-73942/Vistula-task-manager-
