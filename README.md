# Tabula Calculator

A neoclassical calculator built with plain HTML, CSS and JavaScript by Joel Igdao Jr. No libraries, no build step.

- Its own expression engine (a recursive-descent parser, no `eval()`) with correct order of operations, brackets, powers, roots and percent
- Live answer preview, and brackets close themselves when you press equals
- Roman-numeral readout for whole-number results (I to MMMCMXCIX)
- Memory keys (MC, MR, M+, M−), sign toggle and backspace
- History tape saved in the browser with `localStorage`
- Full keyboard support, clear error messages, and a dark/light theme

## Files
- `index.html`: the page and its styles
- `script.js`: the calculator engine, keypad, history tape and theme toggle

## Run it locally
Open this folder in VS Code, right-click `index.html` and choose **Open with Live Server**. You can also just double-click `index.html`.

## Before publishing
In `index.html`, change the "← Joel Igdao Jr. · CV" link at the top (`https://yourusername.github.io/`) to your CV's real address.

## Deploy to GitHub Pages
1. Create a public repo named `tabula-calculator`.
2. Upload `index.html`, `script.js` and this README.
3. Settings → Pages → Deploy from a branch → `main` / root → Save.
4. It will be live at `https://yourusername.github.io/tabula-calculator/`, which is the address your CV links to.
