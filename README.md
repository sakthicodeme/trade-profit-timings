# Daily Trade Profit timings (Chennai + Salem)

Every day at 00:10 IST a GitHub Actions job runs your own GuruAgasthiya 12.8 engine
(headless Chromium, so results match the app exactly), then:
1. finds the day's Trade Profit timings for each city in `config.json`,
2. adds each window to Google Calendar with a popup reminder,
3. sends the list to Telegram.

Weekends are skipped. NSE holidays are not known to the app, so on a holiday you still get timings.

## One-time setup

### 1. GitHub repo
Create a **private** repo, upload this folder, and put your app file at `app/GuruAgasthiya.html`
(17 MB is fine; if the web uploader refuses, use `git push`).

### 2. Telegram
- In Telegram open **@BotFather** → `/newbot` → copy the **bot token**.
- Send any message to your new bot, then open
  `https://api.telegram.org/bot<TOKEN>/getUpdates` and copy `"chat":{"id": ...}` → that is the **chat id**.

### 3. Google Calendar (service account)
- Google Cloud Console → new project → **APIs & Services → Library → Google Calendar API → Enable**.
- **IAM & Admin → Service Accounts → Create** → open it → **Keys → Add key → JSON** (downloads a file).
- In Google Calendar → your calendar's **Settings and sharing → Share with specific people** →
  add the service account's `client_email`, permission **Make changes to events**.
- Calendar ID = your Gmail address (for the main calendar) or the ID under *Integrate calendar*.

### 4. GitHub secrets (Settings → Secrets and variables → Actions)
| Name | Value |
|---|---|
| `GOOGLE_SERVICE_ACCOUNT_JSON` | the whole JSON key file contents |
| `GOOGLE_CALENDAR_ID` | your calendar id |
| `TELEGRAM_BOT_TOKEN` | bot token |
| `TELEGRAM_CHAT_ID` | chat id |

### 5. Test
Actions tab → **Daily Trade Profit timings → Run workflow** (optionally enter a date such as 2026-12-08).
Check Telegram and the calendar. After that it runs by itself.

## Settings (`config.json`)
- `mode`: `"strong"` (default, as in the app) or `"all"` (every window meeting the 4 rules; many more events).
- `reminderMinutesBefore`: e.g. `[10, 2]`.
- `locations`: add or edit cities (lat/lon from the app's own city list).
- `window`: market hours, `ayanamsa`: `kp` or `lahiri`.

## Notes
- Running again for the same day never duplicates events (fixed event ids).
- GitHub cron can start a few minutes late; it is not exact to the second.
- GitHub pauses scheduled workflows after 60 days without repo activity on public repos; use a private repo or push a small commit now and then.
- Local test: `npm install && npx playwright install chromium && node src/main.mjs --dry --date 2026-12-08`
