# 🏁 Akky's Chat — Open Car-Themed Chat

A colorful, racing-themed open chat page. No sign-up, no accounts — just pick a
"plate name" (nickname) and start talking.

## What it does

- Anyone can join and chat freely under a nickname.
- You can change your nickname ("plate") anytime with the ↻ RENAME button.
- No login/password — a fresh plate name is picked each time you open the page.
- Fully colorful racing/car visual theme: checkered flags, license-plate
  nicknames, a dashboard header, and a traffic-light "enter" button.

## Features

- Free-for-all chat under any nickname ("plate"), changeable anytime
- Permanent, shared history via Firebase — works across devices
- Message ticks: single ✓ = sent, double gray ✓✓ = delivered to someone,
  double blue ✓✓ = actually seen
- A short in-browser tune plays when a new message arrives
- A popup + tune shows when someone comes online
- **Owner-only "Clear chat"** button — wipes the whole history for everyone
  after a password prompt (set your password in `script.js` as
  `OWNER_PASSWORD`, default is `akky123` — change this before publishing)

## How it works (important — read this)

This now uses **Firebase Realtime Database** (a free Google service) to
store chat messages. That means:

- Messages are **saved permanently** and shared with everyone.
- Anyone, on any device, anywhere, sees the same live chat and history —
  not just people on the same browser.
- There's still no Node.js/Express server you have to run — Firebase is a
  hosted database the page talks to directly, so it still works perfectly
  on free static hosting like GitHub Pages.

### One-time setup (free, ~5 minutes)

1. Go to <https://console.firebase.google.com> and create a new project
   (any name is fine).
2. In the left menu: **Build → Realtime Database → Create Database** →
   start in **test mode** (fine for a small open chat like this).
3. Click the gear icon → **Project settings** → scroll to "Your apps" →
   click the **</>** (web) icon → register the app (any nickname).
4. Firebase will show you a `firebaseConfig` object with your keys.
   Copy it.
5. Open `script.js` in this project and paste your values into the
   `firebaseConfig` object near the top, replacing the `"YOUR_..."`
   placeholders.
6. Push the updated `script.js` to GitHub. That's it — the live site now
   has permanent, shared chat.

**Note on test mode:** Firebase test-mode rules allow anyone to read/write
the database, and they expire after 30 days. That's fine for trying this
out; before sharing the link widely, tighten the rules under
**Realtime Database → Rules** (Firebase's docs walk through this).

## Running it

No build step needed.

1. Download/clone this folder.
2. Open `index.html` directly in your browser, **or** serve it locally:
   ```bash
   npx serve .
   ```
3. To test the multi-user feel, open the page in two browser tabs side by side.

## Deploying to GitHub Pages

1. Push this folder to a GitHub repository.
2. In the repo, go to **Settings → Pages**.
3. Under "Build and deployment", set source to your main branch, root folder.
4. Your chat page will be live at `https://<your-username>.github.io/<repo-name>/`.

## Files

```
index.html   — page structure
style.css    — racing/car visual theme
script.js    — nickname handling + chat logic
README.md    — this file
```
