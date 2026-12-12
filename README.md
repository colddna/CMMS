# CMMS
lightweight CMMS (Computerized Maintenance Management System)

## Server tasks: the full flow

The Server tasks screen talks to the `first-server` API (Express + MongoDB) at `http://localhost:4000`, or at `EXPO_PUBLIC_API_URL` if that's set.

1. **Opening the screen.** Settings → **Server tasks** opens `/tasks`. The app first reads the saved token, showing a brief spinner while it does. If there's no token, it redirects to `/login`.
2. **Signing up.** The form has name, email and password fields.
   - Before sending, it checks the same rules the server does: all three fields are filled in, the email looks valid, and the password has at least 8 characters.
   - It then sends `POST /signup`.
   - A **201** returns to the login form with the email kept, the password cleared, and "Account created. Log in with your new password." The server doesn't return a token on sign-up, so the user logs in next.
   - A **409** shows "An account with that email already exists."
3. **Logging in.** The form sends `POST /login` as JSON.
   - A **200** saves the returned token and goes to the tasks page with `router.replace("/tasks")`. The token is stored in `localStorage` under `authToken`, through AsyncStorage, which uses the phone's storage on mobile.
   - A **401** shows "Invalid email or password" and keeps the email field filled in.
4. **Loading tasks.** Every request goes through `apiFetch(path, options)` in `src/lib/api.ts`. It puts the API's base URL in front of the path and adds `Authorization: Bearer <token>` when a token is saved. It gives up after 10 seconds. `GET /tasks` then shows a loading, error, empty or list state.
5. **Staying logged in.** The token survives a page refresh until it expires (after 1 hour) or the user logs out.
6. **Logging out.** Log out removes the token and goes to `/login` with `router.replace`, so Back can't return to the task list. If a request that carried a token gets a 401, for example because the token expired, `apiFetch` does the same thing and the login page says "Your login has run out. Please log in again."
7. **Navigation.** The Server tasks and Log in screens both have a "‹ Settings" back button. It works even after a page refresh or a redirect.

## Steps that need a loading and error state

| Step | Loading | Error |
|---|---|---|
| Reading the saved token on open | Spinner | None (no token just means going to login) |
| Sign up (`POST /signup`) | Button shows "Signing up…" and is disabled | Server's message, or the 409 text, shown under the form |
| Log in (`POST /login`) | Button shows "Logging in…" and is disabled | "Invalid email or password", with the email kept |
| Fetching tasks (`GET /tasks`) | Spinner and "Loading tasks…" | "Can't load tasks", the reason, and **Reload** / **Log out** buttons |

Double-submits are blocked twice over. The button is disabled during the request, and a flag that changes instantly stops a fast second press of Enter. Every request times out after 10 seconds, so a server that's down ends in the error state instead of spinning forever.

## Checking that the server enforces the token

1. Logged in and opened the task list.
2. In DevTools → Console, ran `localStorage.removeItem('authToken')`. The token was gone, but the screen still looked logged in.
3. Clicked **Reload** on the task list without refreshing the page.
4. The request went out with no `Authorization` header. The server answered **401 "Authorization header missing"** (visible in the Network tab), and the screen showed "Can't load tasks: Authorization header missing."

**Result:** the server refuses the request even though the app still showed the task list. Access is checked on the server, not just hidden by the app.

`apiFetch` only redirects to login on a 401 when a token was sent, so a wrong password on the login form doesn't wipe the email field. With the token deleted, the request had no token, which is why the screen showed the error instead of bouncing to the login page.
