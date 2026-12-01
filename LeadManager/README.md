# LeadManager

LeadManager is an Expo / React Native app with a small Express backend for Meta
Lead Ads. The backend receives Meta `leadgen` webhook events, fetches the lead's
form fields from the Graph API, and makes leads available to the app through a
REST endpoint and Socket.IO.

> **Current storage limitation:** leads are kept in server memory. They are lost
> when the backend restarts; this project does not use a database.

## Features

- View leads returned by the backend and receive new backend leads over
  Socket.IO.
- Receive Meta webhook verification requests and `leadgen` notifications.
- Fetch lead fields from Graph API `v27.0`.
- Add and remove leads in the app's local UI.

The app's **Add Lead** and **Delete** controls currently update only local UI
state. They do not call the backend. Meta leads received by the backend are
stored in its in-memory list and are returned by `GET /leads`.

## Requirements

- Node.js and npm
- A Meta app configured for Lead Ads webhooks
- A Facebook Page and Instant Form available to that app
- A public HTTPS callback URL for Meta, such as an ngrok tunnel

## Configuration

The Expo app and backend read configuration from `LeadManager/.env`. Add the
following variables and replace the example values:

```dotenv
# Base URL of the Express backend, reachable from the device running the app.
EXPO_PUBLIC_API_URL=https://your-public-host.example

# Must exactly match the Verify Token configured for the Meta webhook.
META_VERIFY_TOKEN=replace-with-your-verify-token

# Page access token used by the backend to fetch submitted lead fields.
META_PAGE_ACCESS_TOKEN=replace-with-your-page-access-token
```

Keep access tokens private. Do not commit `.env` or paste its values into logs,
issues, or messages. Before committing project changes, make sure your local
`.env` file is excluded from version control.

`EXPO_PUBLIC_API_URL` is bundled into the Expo app, so it must be a URL the app
can reach. For a physical phone, `localhost` points to the phone, not your
computer; use a reachable LAN address or public tunnel instead. Restart Expo
after changing this variable.

## Run locally

Install the Expo app dependencies from the project directory:

```bash
npm install
```

### Start the backend

In a separate terminal:

```bash
cd backend
npm install
npm start
```

The Express server listens on port `5000` by default. Set `PORT` to use another
port. The backend loads `META_VERIFY_TOKEN` and `META_PAGE_ACCESS_TOKEN` from
the `.env` file in the project root.

### Expose the backend to Meta

In another terminal, start an HTTPS tunnel to the backend:

```bash
ngrok http 5000
```

In the Meta app's Webhooks configuration, set the callback URL to the current
tunnel URL followed by `/webhook`, for example:

```text
https://your-ngrok-domain.example/webhook
```

Use the same value as `META_VERIFY_TOKEN` for Meta's Verify Token. If the
tunnel URL changes, update the Meta callback URL and `EXPO_PUBLIC_API_URL`, then
restart Expo.

### Start the Expo app

From the project directory, in a separate terminal:

```bash
npm run start
```

Expo also provides these project scripts:

```bash
npm run android
npm run ios
npm run web
```

## Configure Meta Lead Ads

1. In the Meta app's Webhooks configuration, subscribe to the Page `leadgen`
   field and set the callback URL and Verify Token described above.
2. Subscribe the Facebook Page that owns the Instant Form to the app. A
   successful webhook dashboard test confirms delivery of that test event; it
   does not by itself confirm that the selected Page is subscribed.
3. Ensure the Page access token configured as `META_PAGE_ACCESS_TOKEN` is valid
   and authorized to retrieve leads for that Page.
4. In the Lead Ads Testing Tool, choose the same Page and Instant Form, create a
   test lead, and check the backend terminal.

For a successfully fetched lead, the backend logs `Meta lead saved:` followed
by its ID. It looks for the `full_name` and `email` fields. If either is absent,
the lead is skipped.

## Backend API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/` | Basic server response (`Hello World`) |
| `GET` | `/leads` | Return the backend's in-memory lead list |
| `POST` | `/leads` | Add a lead to memory and emit `lead:created` |
| `GET` | `/webhook` | Verify Meta's callback using the configured token |
| `POST` | `/webhook` | Receive a Meta `leadgen` event and fetch the lead |

Example PowerShell request to add a backend lead:

```powershell
$body = @{ name = "Example Lead"; email = "lead@example.com" } | ConvertTo-Json
Invoke-RestMethod -Uri "http://localhost:5000/leads" `
  -Method Post `
  -ContentType "application/json" `
  -Body $body
```

The app currently does not use `POST /leads` for its manual Add Lead control.

## Troubleshooting

### Meta webhook verification fails

- Confirm the backend is running and the tunnel forwards to its port.
- Confirm the callback URL ends in `/webhook`.
- Confirm `META_VERIFY_TOKEN` exactly matches the token in Meta's webhook
  configuration.
- Restart the backend after changing `.env`.

### Dashboard test arrives, but a Testing Tool lead does not

- Confirm the Page `leadgen` field is subscribed in the correct Meta app.
- Confirm the selected Facebook Page is subscribed to that app.
- Confirm the Testing Tool is using the Page and Instant Form connected to the
  app, then check its **Track Status** result.
- Confirm the tunnel is still running and the Meta callback URL uses its current
  URL.

### Backend reports a missing token or Graph API error

- `META_PAGE_ACCESS_TOKEN` is required for the backend to retrieve lead fields.
- Check that the token is valid, has access to the Page, and has the required
  lead retrieval authorization.
- Check the backend terminal for the Graph API status and error details. The
  backend responds with an error when it cannot retrieve a lead, allowing Meta
  to retry the webhook.

### The app does not show a backend lead

- Check that `EXPO_PUBLIC_API_URL` points to the running backend and is
  reachable from the device.
- Check that the backend is running and `GET /leads` returns the expected list.
- Restart Expo after changing `EXPO_PUBLIC_API_URL`.

## Development checks

```bash
npm run lint
npx tsc --noEmit
```

The backend's `npm test` script is currently a placeholder; no backend test
suite is configured yet.
