# vinayaksj-dotcom.github.io

Personal portfolio website for **Vinayak Grandhi** (VLSI Design and Technology, VIT Chennai, Class of 2029), built with plain HTML, CSS, and vanilla JavaScript.

Theme: top-down chip floorplan with copper traces, soft cyan signal pulses, decorative bond pads, and an interactive GitHub pad.

## Files
- `index.html` — page markup, SVG floorplan, mobile stacked layout, and section panels
- `styles.css` — dark navy-black theme, copper/cyan palette, responsive layout, and reduced-motion rules
- `script.js` — decorative pad generation, floorplan zoom/pan, trace highlighting, keyboard shortcuts, hash routing, mobile menu, and copy-URL action

## Preview locally
You can open `index.html` directly in a browser, or run a simple local server (for example, the VS Code **Live Server** extension or `python -m http.server 8000` in this folder and visit `http://localhost:8000`).

## Deploy to GitHub Pages
1. Create a public GitHub repository named `vinayaksj-dotcom.github.io`.
2. Push or upload `index.html`, `styles.css`, `script.js`, and `README.md` to the `main` branch.
3. In the repository, go to **Settings → Pages → Build and deployment**:
   - Source: **Deploy from a branch**
   - Branch: **main** / folder: **/ (root)**
   - Click **Save**.
4. Wait 1–2 minutes, then visit `https://vinayaksj-dotcom.github.io`.

## Adding future content
- **New project**: Duplicate the `<div class="project-card">...</div>` block inside `#panel-project` in `index.html` (and update or remove the `.reserved-slot` box).
- **LinkedIn or email later**: Duplicate the `.contact-card` block inside `#panel-contact` in `index.html`.
- **More skills**: Add `<li>` items under the matching `.chip-list` in `#panel-skills`.
