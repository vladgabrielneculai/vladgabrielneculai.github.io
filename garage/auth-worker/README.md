# Sign in with GitHub (admin mode)

`worker.js` lets the owner sign in to admin mode (`/?admin`) with their GitHub account instead
of pasting a token. It is a Cloudflare Worker, because finishing a GitHub sign-in needs a
secret and a static site cannot keep one. It only ever hands a token to the account named in
`OWNER`, and the site checks that again before it lets anyone edit.

The token it gets comes from a GitHub App installed only on this repository, with permission to
change its contents and nothing else, and it expires after 8 hours.

## Set it up (about 10 minutes, once)

### 1. Create the worker (Cloudflare, free)

1. Sign up or log in at <https://dash.cloudflare.com>.
2. **Workers & Pages → Create → Create Worker**. Name it `portfolio-admin`, then **Deploy**.
3. **Edit code**: replace everything with the contents of `worker.js`, then **Deploy**.
4. Note the worker's address, e.g. `https://portfolio-admin.YOUR-NAME.workers.dev`.

### 2. Create the GitHub App

1. GitHub → **Settings → Developer settings → GitHub Apps → New GitHub App**.
2. **GitHub App name**: anything unique, e.g. `VGN Portfolio Admin`.
3. **Homepage URL**: `https://vladgabrielneculai.github.io`
4. **Callback URL**: the worker's address followed by `/callback`, e.g. `https://portfolio-admin.YOUR-NAME.workers.dev/callback`
5. Keep **Expire user authorization tokens** ticked. Untick **Webhook → Active**.
6. **Permissions → Repository permissions → Contents: Read and write.** Nothing else.
7. **Where can this GitHub App be installed?** Only on this account. Then **Create GitHub App**.
8. On the app's page, copy the **Client ID**, then **Generate a new client secret** and copy it
   (it is shown only once; never put it in the repository or send it to anyone).
9. **Install App** (left menu) → **Install** → **Only select repositories** → `vladgabrielneculai.github.io`.

### 3. Give the worker its settings

In Cloudflare, open the worker → **Settings → Variables and secrets** and add:

| Name | Type | Value |
| --- | --- | --- |
| `CLIENT_ID` | Text | the Client ID from step 2.8 |
| `CLIENT_SECRET` | Secret | the client secret from step 2.8 |
| `OWNER` | Text | `vladgabrielneculai` |
| `SITE` | Text | `https://vladgabrielneculai.github.io` |

Then **Deploy**.

### 4. Point the site at the worker

Set `AUTH_URL` in `src/admin/github.ts` to the worker's address (no trailing slash), then publish
the site. The sign-in screen at `/?admin` now shows **Sign in with GitHub**; the token form is
still there under "Use an access token instead".
