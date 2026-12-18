# AquaPure Part B — Automated Daily Instagram Product Posting (n8n)

This directory contains the importable n8n workflow, validation scripts, and setup guide for AquaPure's automated daily Instagram product-posting pipeline.

## Files
- `workflows/daily-instagram-post.json` — Importable n8n workflow (`active: false` by default).
- `scripts/productSelection.mjs` — Pure JS product selection, duplicate-post prevention, and payload builder mirroring the workflow Code nodes.
- `scripts/validate-workflow.mjs` — Validates workflow JSON integrity, timezone (`Asia/Kolkata`), schedule (`10:00`), connections, dry-run guard, and checks for hardcoded secrets.
- `scripts/workflow.test.mjs` — Node test suite (`node --test`) verifying product filtering, 7-day cooldown rotation, same-day duplicate prevention, and dry-run guards.

---

## Workflow Behavior
1. **Schedule Trigger (`Daily 10:00 AM IST`)** or **Manual Trigger** starts the run.
2. **Firestore Read**: Fetches `products` and `socialPostLogs` using n8n's Firebase Service Account credential.
3. **Product Selection & Duplicate Prevention**:
   - Halts cleanly if a **live** post (`status == 'success'` and `mode == 'live'`) was already published today in `Asia/Kolkata`.
   - Filters for `isActive === true` and `stock > 0`.
   - Avoids repeating products posted in the last **7 days**, selecting the least-recently posted eligible SKU.
4. **AI Caption Generation (`Gemini`)**: Generates an accurate marketing caption + hashtags from the selected product's real Firestore attributes (`retryOnFail: true`, `maxTries: 3`).
5. **AI Promotional Image + Public HTTPS Hosting**:
   - Generates a 1:1 studio product image via AI Image API (falls back gracefully to the product's existing `imageUrl` if unavailable).
   - Uploads the image to Cloudinary so Meta's Graph API receives a publicly accessible `https://` URL.
6. **Safe Dry-Run Guard (`AQUAPURE_IG_DRY_RUN`)**:
   - **Default (`AQUAPURE_IG_DRY_RUN` unset or `'true'`)**: Skips Meta Graph API calls and logs the generated caption, product ID, and image URL to Firestore `socialPostLogs` with `mode: 'dry_run'` and `igMediaId: null`.
   - **Live Mode (`AQUAPURE_IG_DRY_RUN=false` AND valid `https://` image URL)**:
     1. `POST /{ig-user-id}/media` (create media container)
     2. `Wait 10s` + `GET /{creation_id}?fields=status_code` (verify ingestion)
     3. `POST /{ig-user-id}/media_publish` (publish post and capture `igMediaId`)
     4. Writes `socialPostLogs` with `status: 'success'`, `mode: 'live'`, and `igMediaId`.
7. **Failure Logging**: Errors in caption generation or Meta Graph API calls route to `Log Failure to Firestore` (`status: 'failed'`, `errorMessage`).

---

## Credential Checklist (Never Commit Secrets)

Configure these in your n8n environment (`.env` / Docker env) and n8n Credentials UI:

### 1. Firebase Service Account (n8n Credential)
- In Google Cloud / Firebase Console → **Project Settings → Service Accounts → Generate new private key**.
- In n8n → **Credentials → New → Google Firebase Cloud Firestore OAuth2 API** (or Service Account), paste the service account details.
- Name it `AquaPure Firebase Service Account` and link it to the four Firestore nodes.
- Never place service account JSON inside `apps/admin`, `apps/mobile`, or Git.

### 2. Gemini API (Caption & Image Generation)
- `GEMINI_API_KEY`: API key from Google AI Studio.
- Optional `AI_IMAGE_ENDPOINT`: Defaults to `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict`.

### 3. Public HTTPS Image Hosting (Cloudinary Free Tier)
- `CLOUDINARY_CLOUD_NAME`: Your Cloudinary cloud name.
- `CLOUDINARY_UPLOAD_PRESET`: Unsigned upload preset configured for `aquapure-social`.

### 4. Meta Instagram Graph API (Required for Live Publishing)
- **Account Prerequisite**: Target Instagram account **must** be an **Instagram Professional** account (**Business** or **Creator**). Personal Instagram accounts cannot publish via API.
- **Permissions**:
  - **Instagram Login (`IG_GRAPH_BASE_URL=https://graph.instagram.com/v22.0`)**: `instagram_business_basic`, `instagram_business_content_publish`.
  - **Facebook Login with linked Page (`IG_GRAPH_BASE_URL=https://graph.facebook.com/v22.0`, default)**: `instagram_basic`, `instagram_content_publish`, `pages_read_engagement`.
- **Environment Variables**:
  - `IG_USER_ID`: Your Instagram Business/Creator Account ID.
  - `META_IG_ACCESS_TOKEN`: Long-lived access token with publishing permissions.
  - `IG_GRAPH_BASE_URL`: Optional, defaults to `https://graph.facebook.com/v22.0`.
  - `AQUAPURE_IG_DRY_RUN`: Keep `'true'` for testing; set `'false'` only when ready for live publishing.

---

## Import & Execution Steps

1. **Validate locally before importing**:
   ```powershell
   node n8n/scripts/validate-workflow.mjs
   node --test n8n/scripts/workflow.test.mjs
   ```
2. **Start n8n locally** (example with `npx` or Docker):
   ```powershell
   $env:AQUAPURE_IG_DRY_RUN="true"
   $env:FIREBASE_PROJECT_ID="aquapure-29984"
   $env:GEMINI_API_KEY="<your-gemini-key>"
   npx n8n start
   ```
3. **Import the workflow**:
   - Open n8n UI (`http://localhost:5678`) → **Workflows → Import from File** → select `n8n/workflows/daily-instagram-post.json`.
   - Attach your `AquaPure Firebase Service Account` credential to the Firestore nodes.
4. **Run a Dry-Run Test**:
   - Click **Execute Workflow** (triggers `Manual Trigger (Dry-Run Test)`).
   - Confirm `socialPostLogs` receives a new document with `mode: "dry_run"`, `status: "success"`, and a generated caption.
5. **Enable Live Daily Publishing** *(only after verifying Meta IG credentials)*:
   - Set `AQUAPURE_IG_DRY_RUN=false`, `IG_USER_ID`, `META_IG_ACCESS_TOKEN`, and Cloudinary variables.
   - Toggle the workflow **Active** in n8n to run daily at **10:00 AM Asia/Kolkata**.
