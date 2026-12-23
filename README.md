# Client Khata

A simple tracker for freelancers: who to call today, what was said last time, and whose payment is pending.

## Open it

Unzip the folder and double-click `index.html`. There is nothing to install, and it works offline.

To use it on your phone, or from a link, upload the folder to any static host (Netlify, GitHub Pages, Vercel). Each browser keeps its own separate data.

## Your data

Everything is saved in the browser you use, on that device. There is no server or account.

- Clearing browsing data erases your clients. Use **Customize > Backup > Download backup** regularly.
- To move to another computer or browser, download a backup from the old one, then open it in the new one with **Open backup**.

## Files

| File | What it does |
| --- | --- |
| `index.html` | The page |
| `css/styles.css` | All styling |
| `js/themes.js` | Colour themes and fonts. Add your own theme here |
| `js/store.js` | Default settings, saving and loading |
| `js/views.js` | The Today and All clients pages |
| `js/dialogs.js` | Add client, log call, client details |
| `js/settings.js` | The Customize panel |
| `js/app.js` | What each button does |

Plain HTML, CSS and JavaScript with no build step. The bundled fonts are under the SIL Open Font License (`fonts/LICENSES.txt`).
