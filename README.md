# ⚔ No Man's Idle

> *A historically-themed idle strategy game set across the major battles of the First World War (1914–1918).*

Command the Allied forces from the outbreak of the Great War through to the Armistice. Recruit infantry battalions, deploy artillery, appoint legendary generals, research the technologies that defined modern warfare, and progress through five chapters of authentic historical battles.

![Status](https://img.shields.io/badge/status-playable-green) ![License](https://img.shields.io/badge/license-MIT-blue) ![No Build](https://img.shields.io/badge/build-none%20required-brightgreen)

---

## ✨ Features

- **5 historical chapters** — From the Battle of Mons (1914) to the Armistice (1918)
- **15 real battles** — Verdun, the Somme, Passchendaele, Vimy Ridge, Amiens, Jutland, and more
- **6 unit types** — Infantry, Artillery, Royal Engineers, RFC, Tank Corps, Naval Squadrons
- **4 historical generals** — Haig, Plumer, Allenby, and Foch, each with unique bonuses
- **8-project research tree** — Creeping Barrage, Tunnelling Companies, Tank Tactics, Room 40 Signals, Combined Arms Doctrine
- **14 achievements** to unlock
- **Prestige system** — Sign the Armistice and start a new campaign with permanent bonuses
- **Offline progression** — Resources accumulate while you're away (8-hour cap)
- **Save/load** — Auto-saves to browser, plus export/import save strings
- **No tracking, no ads, no monetization** — Just history

---

## 🚀 Quick Start

### Play locally

Just open `index.html` in any modern browser. That's it. No install, no build step, no dependencies.

```bash
git clone https://github.com/YOUR-USERNAME/no-mans-idle.git
cd no-mans-idle
open index.html   # macOS
# or
xdg-open index.html   # Linux
# or just double-click the file
```

### Deploy to GitHub Pages

1. Push this repo to GitHub
2. Go to **Settings → Pages**
3. Set source to **`main` branch / root**
4. Wait ~30 seconds — your game will be live at `https://YOUR-USERNAME.github.io/no-mans-idle/`

That's the entire deployment process.

### Deploy elsewhere

The whole game is three static files. Drop them on:
- Netlify (drag the folder onto netlify.com)
- Vercel (`vercel deploy`)
- Cloudflare Pages
- Any static host
- Even an S3 bucket

---

## 🎮 How to Play

1. **Start by recruiting Infantry Battalions** in the UNITS tab — they generate Manpower over time.
2. **Order Assaults** on the FRONT tab to push battle progress (or press **Space**).
3. **Win battles** to earn Medals.
4. **Appoint Generals** in the STAFF tab using your Medals — they automate fronts and provide huge bonuses.
5. **Research technology** in the RESEARCH tab to unlock multipliers.
6. **Complete all 5 chapters** of the war, then sign the **Armistice** to prestige and earn permanent bonuses for your next run.

**Tip:** Hire Sir Douglas Haig as soon as you can afford him (3 Medals, Chapter 1) — he automates assault orders so you don't have to keep clicking.

---

## 🛠️ Tech Stack

**None.** Vanilla HTML, CSS, and JavaScript. No frameworks, no build tools, no `node_modules`. The entire game is around 1,500 lines of readable code split across three files:

- `index.html` — Page structure and modals (~80 lines)
- `style.css` — All styling, including the sepia trench-warfare aesthetic (~700 lines)
- `game.js` — Game logic, state, and rendering (~750 lines)

Saves are stored in the browser via `localStorage` under the key `noMansIdle_v1`.

---

## 📁 Project Structure

```
no-mans-idle/
├── index.html      # Main HTML structure
├── style.css       # All styles (WW1 sepia aesthetic)
├── game.js         # Game engine, state, and rendering
├── README.md       # This file
├── LICENSE         # MIT
└── .gitignore
```

---

## 🎨 Design Notes

The aesthetic was deliberately chosen to evoke a 1914–1918 field-command office: aged paper, sepia tones, typewriter typography (`Special Elite`), brass-coloured accents, hand-drawn trench-line motifs, and a vintage telegram feel for notifications.

Color palette:
- Background: deep sepia `#0f0804`
- Borders: warm brown `#4a2c10`
- Gold accents: `#c9a432` / `#f0c44a`
- Text: aged cream `#e8d4b0`

---

## 🪖 Historical Notes

Every battle, general, and technology in this game is real. Casualty figures and historical context are sourced from:

- Imperial War Museums (UK)
- National WWI Museum and Memorial (Kansas City)
- Britannica and Wikipedia (cross-referenced)

The game is a respectful tribute to one of the most transformative — and devastating — conflicts in modern history. **Lest we forget.**

---

## 📜 License

[MIT](LICENSE) — do whatever you like, attribution appreciated.

---

## 🤝 Contributing

This is a small personal project, but PRs are welcome — especially for:
- Additional historical battles or theatres (Italian Front, Mesopotamia, the Eastern Front in detail)
- Balance tweaks
- Bug fixes
- Translations

---

*"At the going down of the sun and in the morning, we will remember them."*
*— Laurence Binyon, 1914*
