# Ops Floor TV

Fixed-URL static page for the ops-floor TV. Embeds the **Ops Floor TV** Preset dashboard. In Phase 2, rotates through one team-lead view every 5 minutes.

- **Fixed URL:** `https://<org>.github.io/ops-tvs/` (set after enabling GitHub Pages)
- **Preset workspace:** `https://610430a5.eu5a.app.preset.io`
- **Source dataset:** `prod.prs_ops.prs__all_agent_daily_productivity_metrics__ops` (Preset `dataset_id: 1265`)

## Files

| File | Purpose |
|---|---|
| `index.html` | Single full-viewport iframe + 30 lines of rotation JS |
| `config.js` | List of `{name, url}` views + rotation interval |

## How it works

The page is a single iframe. `config.js` defines the views to cycle through. `index.html` reads the list and rewrites the iframe `src` every `ROTATION_MS` ms. No backend, no build step, no dependencies.

Phase 1 ships with a single view (company-wide, no filter) and rotation disabled. Phase 2 adds one entry per TL — capture each URL by applying the `REPORTING_TO` filter in Preset and copying the URL (Preset writes the encoded `native_filters` state into the URL for us).

## Updating

| What you want to change | How |
|---|---|
| Add/remove a TL | Edit `config.js` → `git push` → TV picks it up on next reload (~1 min) |
| Change rotation interval | Edit `ROTATION_MS` in `config.js` → `git push` |
| Swap a chart | Edit the dashboard in Preset → TV picks it up on next cache TTL expiry (≤30 min) |
| Move data source | Edit the chart's SQL in Preset |

## Kiosk setup

On the TV's mini-PC:

```bash
# macOS
open -a "Google Chrome" --args --kiosk --app=https://<org>.github.io/ops-tvs/

# Linux
google-chrome --kiosk --app=https://<org>.github.io/ops-tvs/

# Windows
"C:\Program Files\Google\Chrome\Application\chrome.exe" --kiosk --app=https://<org>.github.io/ops-tvs/
```

Once Chrome is open at the page:
1. Log into Preset with the dedicated `ops-tv-kiosk` account (read-only access to the **Ops Floor TV** dashboard)
2. Tick "remember me" so the session cookie persists across reboots
3. Reload the page — dashboard should render without auth prompts

The kiosk account exists so this TV's session has minimal blast radius if the machine is left unattended.

## "No impact" — how the rotation doesn't hammer Snowflake

Each chart in the Preset dashboard has `cache_timeout` set to **at least the full rotation cycle** (e.g. 6 TLs × 5 min = 30 min cache). Result: every (chart × TL) pair hits Snowflake **at most once per cycle**. After warmup, steady-state Snowflake load is ~0 queries/min — the TV runs entirely off Preset's query cache.

Rule of thumb when adding a TL: bump `cache_timeout` to `(rotation_minutes × num_TLs + 5) × 60` seconds.

## Verifying changes on the TV

1. Push to `main`
2. Wait ~1 min for GitHub Pages CDN to pick it up
3. Reload the TV (or wait for the next view rotation, which forces a re-read)
