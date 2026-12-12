# CMMS
lightweight CMMS (Computerized Maintenance Management System)

## Server tasks

Settings → **Server tasks** shows your tasks from the `first-server` API (`http://localhost:4000`).

- **Sign up / Log in** at `/login`. The login token is saved in `localStorage` (`authToken`).
- **Requests** go through `apiFetch` (`src/lib/api.ts`), which adds the token to every call.
- **Log out**, or an expired token, clears it and goes back to `/login`.
- Each request shows a loading state while it runs and an error message if it fails.
- Deleting the token in DevTools and reloading the list gets a **401** from the server: the server checks the token, not just the app.
