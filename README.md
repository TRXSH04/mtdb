# mtdb — Cleaner MonkeyType Stats Dashboard

A calmer, clearer analytics dashboard for [MonkeyType](https://monkeytype.com), built to feel right at home for MonkeyType users.

**Live app:** https://mt-db.vercel.app *(starts in Demo Mode so you can explore immediately without connecting an account)*

## Features

- **Overview & PB Matrix:** Clean KPI cards (animated numbers), 6-month Activity Heatmap, Active Goals strip, and a full Personal Bests matrix across modes, languages, and modifiers (`@punc`, `#num`).
- **Progress & Learning Curves:** Rolling 10-test trendlines, weekly learning curve, WPM distribution histogram, accuracy vs. speed scatter plot, mode/language comparison, and PB milestones.
- **Click Any Run Anywhere:** Click any run in the Best Speed card, trend chart, weekly curve, scatter plot, PB milestones, or test history to inspect full stats or permanently hide outliers locally.
- **MonkeyType UX:**
  - Press `Esc` (or `Ctrl+Shift+P`) for the single-list Command Line with instant live preview across all **188 official MonkeyType themes** and fonts.
  - **Custom Theme Editor** with live color preview.
  - **Custom Background Images** (upload or URL, with smooth GPU-accelerated blur & opacity sliders).
  - **MonkeyType Presets** (auto-synced via ApeKey or imported via MonkeyType's Export Settings JSON).
  - **Keyboard Shortcuts:** `1–4` tabs, `R` sync, `S` share card, `Esc` command line.
- **Shareable Stats Card (PNG):** 1-click 2x Retina PNG export in your active theme, ready for Discord.
- **ApeKey + CSV & Backup Support:** Live sync via MonkeyType ApeKey (with optional background auto-sync), full MonkeyType CSV import (for tests beyond the 1,000-test API limit), plus CSV/JSON backup export & restore.

## Privacy

All of your tests, ApeKey, goals, presets, custom themes, and hidden test IDs are stored **100% locally in your browser (IndexedDB)**. The `/api/sync` route is a stateless proxy to `api.monkeytype.com` and does not store any user data on a server.

## Run Locally

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Credits

- Theme definitions imported from [monkeytypegame/monkeytype](https://github.com/monkeytypegame/monkeytype) (GPL-3.0).
