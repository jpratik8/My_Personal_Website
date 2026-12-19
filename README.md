# joshipratik.com

Personal portfolio of Pratik Joshi: home, experience, projects, resume and contact.

## Editing content
All text lives in **`data/portfolio.json`**. Edit it there; there's no need to touch the HTML. Replace every `EDIT` value before sharing the site.

Values that still start with `EDIT` are hidden on the site.

The resume is **`assets/Pratik_Joshi_Resume.pdf`**. Replace that file to update it.

Projects without a description stay hidden.

After changing `styles.css` or `script.js`, raise the `?v=` number in `index.html` so visitors get the new version at once.

## Files
| File | Purpose |
|---|---|
| `index.html` | Page structure |
| `styles.css` | Design and mobile layout |
| `script.js` | Loads the JSON, navigation, contact form |
| `data/portfolio.json` | All your content |
| `assets/Pratik_Joshi_Resume.pdf` | Downloadable resume |
| `CNAME` | Custom domain (joshipratik.com) |
| `.github/workflows/pages.yml` | Auto-deploys on every push to `main` |

## Preview locally
```
python3 -m http.server
```
Then open http://localhost:8000. Opening `index.html` directly won't load the JSON.

## Contact form
The form opens the visitor's email app with the message filled in. To receive messages straight to your inbox instead, create a free form at formspree.io and point the form at it.
