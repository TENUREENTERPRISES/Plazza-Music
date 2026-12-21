# PLAZZA MUSIC — Manual Cloudflare OTA Update Guide

PLAZZA MUSIC uses a **100% self-hosted manual OTA update system** powered by **Cloudflare Workers** (`plazza-ota`) and **Cloudflare R2** (`plazza-ota-bundles`). There is no Capgo Cloud subscription required.

## Core Rule: Manual Publishing Only
- **Pushing to GitHub (`main`) does NOT publish an OTA update to live users.**
- You can push, test, and iterate freely on web/development without affecting installed iOS apps.
- Live OTA updates are **only** published when you explicitly instruct Antigravity:
  > **"Publish the latest PLAZZA MUSIC update."**
  *(Or when you manually run the **Manual OTA Update (Cloudflare R2)** workflow in GitHub Actions.)*

---

## Separate Development & Production Workflows

| Environment | Purpose | Channel | Trigger |
| --- | --- | --- | --- |
| **Development** | Testing changes before releasing to users | `development` | `npm run ota:publish:dev` or GitHub Actions (`channel: development`) |
| **Production** | Live iOS app users (`com.plazzamusic.app`) | `production` | Tell Antigravity **"Publish the latest PLAZZA MUSIC update."** or GitHub Actions (`channel: production`) |
| **Native iOS (.ipa)** | Native plugin, `ios/**`, or `capacitor.config.ts` changes | App Store / Transporter | `.github/workflows/ios-ipa.yml` (ordinary web changes **never** build a new IPA) |

---

## How to Validate, Publish & Roll Back

### 1. Dry-Run Validation (does NOT affect live users)
```bash
npm run ota:validate
```
Type-checks, builds `dist/`, verifies `dist/index.html`, packages a `.zip`, and computes its SHA-256 checksum without uploading anything.

### 2. Publish an Update (requires `OTA_PUBLISH_TOKEN`)
- **To development:** `OTA_PUBLISH_TOKEN=<token> npm run ota:publish:dev`
- **To production:** Tell Antigravity **"Publish the latest PLAZZA MUSIC update."** or run:
  ```bash
  OTA_PUBLISH_TOKEN=<token> npm run ota:publish:prod
  ```
- **Via GitHub Actions:** Open **Actions → Manual OTA Update (Cloudflare R2) → Run workflow**, choose `action: publish` and `channel: production` (or `development`).

### 3. Instant Rollback & Version History
The Worker automatically stores the previous **20 releases** in R2 (`history/<channel>.json`).
- **Roll back to previous release:**
  ```bash
  OTA_PUBLISH_TOKEN=<token> npm run ota:rollback:prod
  ```
- **Via GitHub Actions:** Run **Manual OTA Update (Cloudflare R2)** with `action: rollback`, `channel: production`, and optional `rollback_version`.
- **Automatic device rollback:** Installed iOS apps verify the SHA-256 checksum before installing and automatically revert to the previous working bundle if a bad update fails to call `CapacitorUpdater.notifyAppReady()` within **10 seconds**.

---

## Required One-Time Setup
1. **Cloudflare R2:** Enable R2 in Cloudflare Dashboard → create bucket `plazza-ota-bundles` → deploy `ota-worker/` (`plazza-ota`) → set Worker secret `OTA_PUBLISH_TOKEN`.
2. **GitHub Actions Secret:** Add `OTA_PUBLISH_TOKEN` under **Settings → Secrets and variables → Actions** in `TENUREENTERPRISES/Plazza-Music`.
3. **Apple Signing (only for native `.ipa` builds):** Add `APPLE_TEAM_ID`, `IOS_DIST_CERT_BASE64`, `IOS_DIST_CERT_PASSWORD`, and `IOS_PROVISION_PROFILE_BASE64`.
