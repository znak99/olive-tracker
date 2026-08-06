# Olive Tracker

Olive Tracker is a single-user PWA that reads Olive Flexible Pay notification emails, stores normalized transactions in Google Sheets, and delivers payment notifications to an installed iPhone app. The production app is available at <https://olive-tracker.pages.dev/>.

## Architecture

```text
Gmail (vpass.ne.jp)
   |  1-minute GAS trigger, time-cursor search
   v
Google Apps Script + Google Sheets
   |  GAS_TOKEN
   v
Cloudflare Pages Functions (/api/*)
   |-- APP_TOKEN authentication
   |-- GAS proxy (the GAS URL remains private)
   |-- Workers KV push subscriptions
   `-- VAPID Web Push delivery
   |
   v
React PWA on Cloudflare Pages
   |
   v
Apple Push Service -> iOS home-screen PWA
```

Google Apps Script is the only component that reads Gmail and writes Sheets. The browser calls only same-origin `/api/*` routes. Pages Functions authenticate the request, proxy reads to GAS, and send Web Push notifications. The browser no longer polls for notifications; GAS still checks Gmail once per minute.

## Repository layout

```text
api/                    Google Apps Script source and manifest
client/src/             React PWA and custom service worker
client/functions/       Cloudflare Pages Functions
client/public/          PWA manifest and icons
.github/workflows/      clasp-based GAS deployment
```

`api/` in GitHub is the source of truth. Do not edit production code directly in the Apps Script editor because the next `clasp push` will overwrite it.

## Requirements

- Node.js 20 and npm
- A Google account with access to the Apps Script project and spreadsheet
- `clasp` authentication for that Google account
- A Cloudflare Pages project connected to this repository
- A Workers KV namespace bound as `OLIVE_KV`
- An iPhone with the PWA installed on the home screen for push notifications

The intended deployment is for one user and one or two devices and fits within the free service tiers.

## Configuration

### Cloudflare Pages build variable

| Name | Purpose | Format |
|---|---|---|
| `VITE_VAPID_PUBLIC_KEY` | Browser push subscription | Base64url P-256 public key; public by design |

Do not create `VITE_API_BASE_URL` or `VITE_APP_TOKEN`. Every `VITE_*` value is embedded in the client bundle and is not a secret.

### Cloudflare Pages runtime secrets

| Name | Purpose | Format |
|---|---|---|
| `APP_TOKEN` | User-entered app password/access token | A strong value chosen for this private app |
| `GAS_BASE_URL` | Deployed GAS web-app endpoint | `https://script.google.com/macros/s/<deployment-id>/exec` |
| `GAS_TOKEN` | Pages Functions to GAS authentication | Random secret, different from the other tokens |
| `VAPID_PUBLIC_KEY` | Web Push sender public key | Same public key as `VITE_VAPID_PUBLIC_KEY` |
| `VAPID_PRIVATE_KEY` | Web Push signing key | Matching Base64url private key |
| `VAPID_SUBJECT` | VAPID contact | `mailto:you@example.com` |
| `PUSH_SEND_TOKEN` | GAS to push endpoint authentication | Random secret, different from `APP_TOKEN` |

### Cloudflare binding

| Type | Variable | Purpose |
|---|---|---|
| Workers KV | `OLIVE_KV` | Stores subscriptions under `sub:*` keys |

Set variables, secrets, and the KV binding for the production environment. A changed build variable requires a new Pages deployment.

### Google Apps Script properties

Open **Project Settings -> Script Properties** and configure:

| Key | Purpose | Value |
|---|---|---|
| `GAS_TOKEN` | Validates GAS reads | Same value as the Cloudflare secret |
| `PUSH_ENDPOINT` | Receives new-transaction notifications | `https://olive-tracker.pages.dev/api/push/send` |
| `PUSH_SEND_TOKEN` | Authenticates push delivery | Same value as the Cloudflare secret |
| `last_sync_epoch` | Successful-sync cursor | Managed automatically; do not edit normally |

### GitHub Actions secret

| Name | Purpose | Value |
|---|---|---|
| `CLASP_CREDENTIALS` | Authorizes the GAS deployment workflow | The complete JSON content of `~/.clasprc.json` after `clasp login` |

Never commit `.clasprc.json`, private VAPID keys, or runtime tokens.

## Initial setup

### 1. Install and build the client

```bash
git clone https://github.com/znak99/olive-tracker.git
cd olive-tracker/client
npm ci
npm run build
```

For UI development, run `npm run dev`. Vite alone does not emulate Pages Functions, so live `/api/*` calls require the Cloudflare Pages runtime or the deployed site.

### 2. Generate VAPID keys

```bash
cd client
node generate-vapid-keys.cjs
```

Register the public key as both `VITE_VAPID_PUBLIC_KEY` and `VAPID_PUBLIC_KEY`, and register the private key only as `VAPID_PRIVATE_KEY`. Replacing the key pair invalidates existing subscriptions, so subscribe again from each device afterward.

### 3. Configure Cloudflare Pages

Connect the GitHub repository and use these build settings:

| Setting | Value |
|---|---|
| Production branch | `main` |
| Root directory | `client` |
| Build command | `npm run build` |
| Build output directory | `dist` |

Create the runtime secrets and build variable listed above, create a KV namespace, and bind it as `OLIVE_KV`. A push subscription is working when a `sub:*` key appears in that namespace.

### 4. Connect Google Apps Script with clasp

Install Node.js first, then authenticate interactively:

```bash
cd api
npx @google/clasp login
```

For the one-time drift check before enabling CI:

```bash
npx @google/clasp pull
git status
git diff
```

Proceed only if there is no content difference. GitHub remains authoritative after this check. A manual source upload, when required, is:

```bash
cd api
npx @google/clasp push --force
```

Normal GAS source uploads are performed by GitHub Actions whenever a commit touching `api/**` reaches `main`.

### 5. Update the GAS web-app deployment

`clasp push` updates source files but does not publish a new version of the existing web app. In Apps Script:

1. Open **Deploy -> Manage deployments**.
2. Edit the existing web-app deployment.
3. Select **New version** and deploy it.
4. Keep the existing deployment ID and `/exec` URL.
5. Register that URL as Cloudflare's `GAS_BASE_URL`.

Do not routinely run `clasp deploy`; it may create another deployment and require changing `GAS_BASE_URL`.

### 6. Authorize GAS and create triggers

In the Apps Script editor, run `setupTrigger()` once and approve access to Gmail, Sheets, and external requests. Confirm that only these project triggers exist:

- `autoSync`: every minute
- `dailyMaintenance`: once daily around 04:00 JST

Then run `runAllTests()` and confirm that all tests pass.

## API

The PWA uses same-origin routes:

| Method | Route | Authentication | Purpose |
|---|---|---|---|
| `GET` | `/api/summary` | `X-Olive-Token` | Current-month summary |
| `GET` | `/api/transactions?month=yyyyMM` | `X-Olive-Token` | Transactions for a month |
| `GET` | `/api/monthly` | `X-Olive-Token` | Monthly totals |
| `POST` | `/api/push/subscribe` | `X-Olive-Token` | Store a push subscription |
| `POST` | `/api/push/unsubscribe` | `X-Olive-Token` | Remove a push subscription |
| `POST` | `/api/push/send` | `X-Olive-Push-Token` | Deliver notifications from GAS |

The GAS web app also validates `GAS_TOKEN`; calling its URL without the token returns an unauthorized response.

## Development checks

```bash
cd client
npm run build
```

After GAS changes are deployed, run `runAllTests()` in the Apps Script editor. Basic production checks can be made without placing secrets in shell history:

```bash
read -rsp 'APP_TOKEN: ' OLIVE_APP_TOKEN
echo
curl -i -H "X-Olive-Token: $OLIVE_APP_TOKEN" \
  https://olive-tracker.pages.dev/api/summary
unset OLIVE_APP_TOKEN
```

A request without `X-Olive-Token` must return HTTP 401.

## Deployment

1. Commit changes with the appropriate phase or component prefix.
2. Push to `main`.
3. Cloudflare Pages automatically builds and deploys client and Functions changes.
4. If `api/**` changed, the **Deploy GAS** GitHub Action runs `clasp push --force`.
5. For GAS web API source changes, update the existing web-app deployment to a new version as described above.
6. Verify the public endpoint, then test the affected feature on the installed PWA.

## iPhone installation and push notifications

iOS push requires a home-screen-installed PWA. An ordinary Safari or Chrome tab is not a substitute.

1. Open <https://olive-tracker.pages.dev/> in Safari.
2. Use **Share -> Add to Home Screen**.
3. Launch Olive Tracker from its home-screen icon.
4. Enter the `APP_TOKEN` value as the access password. It is stored in that app's local storage.
5. Tap **Enable notifications** and allow the iOS permission prompt.
6. Confirm that a `sub:*` key appears in `OLIVE_KV`.

The permission request must originate from the button tap. Opening the site in a normal browser tab displays the installation guidance instead. If an updated icon remains cached, remove the home-screen app and add it again.

## Operations and troubleshooting

- **GAS executions:** Apps Script -> Executions shows trigger results and authorization failures.
- **Application logs:** the spreadsheet `log` sheet contains SEARCH, PARSE, WRITE, PUSH_SENT, ERROR, and completion events.
- **Missing push:** confirm the home-screen app's notification permission, the KV `sub:*` key, GAS `PUSH_ENDPOINT`, and matching `PUSH_SEND_TOKEN` values.
- **API 401:** re-enter the current `APP_TOKEN`; a rejected token is removed from local storage automatically.
- **GAS 404 or old response:** update the existing web-app deployment to a new version and verify `GAS_BASE_URL`.
- **VAPID rotation:** update all three VAPID variables, redeploy Pages, and subscribe every device again.

Keep `APP_TOKEN`, `GAS_TOKEN`, and `PUSH_SEND_TOKEN` as three different values. Although the GAS web app permits anonymous network access, its application-level token check and the Pages gateway prevent unauthenticated data reads.
