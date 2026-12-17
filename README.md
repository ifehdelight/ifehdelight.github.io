# ifehdelight.

Personal portfolio of **ifehdelight.** — a software engineering student based in Nigeria, building thoughtful web products and strengthening foundations in AI engineering.

**Live site:** [ifehdelight.github.io](https://ifehdelight.github.io/)

> Curious about systems. Building toward AI engineering.

## About

This repository contains the source for my personal portfolio site. It started with frontend development, and is growing toward bigger questions: how systems hold together, where the data goes, and what makes software dependable.

The site is deliberately build-free — plain HTML, CSS, and JavaScript — so it stays easy to read, easy to host, and fast to load.

## What's on the site

| Section | Description |
| --- | --- |
| **Hero** | Introduction and a three-step learning-path console: data & fundamentals → models & evaluation → useful AI products. |
| **About** | My background, point of view, and direction. |
| **Selected work** | Four featured projects (see below). |
| **Toolkit** | Tools actually used in public projects — not a wish-list. |
| **Journey** | Timeline: software engineering foundations → mathematics & machine learning → AI engineering. |
| **Contact** | A form that opens your email app with the message pre-filled, plus direct contact options. |
| **Python Playground** | An in-browser Python editor (see below). |

Other details:

- **Quick section search** — press `/` or `Ctrl`/`Cmd` + `K` to jump to a section, `Esc` to close. The mobile menu and search are fully keyboard-accessible with proper ARIA states.
- **Scroll reveals** — sections animate in via `IntersectionObserver`, with a no-JS / no-observer fallback.
- **SEO & social sharing** — Open Graph / Twitter meta tags, canonical URL, JSON-LD `Person` schema, `robots.txt`, and `sitemap.xml`.
- **Installable (PWA)** — `site.webmanifest` with icons and a dark (`#0d1117`) theme, matching the GitHub-dark styling.
- **Accessibility** — skip link, semantic landmarks, visible focus handling, and reduced-motion-friendly reveals.
- **Security headers** — a restrictive Content Security Policy (`default-src 'self'`, no objects/plugins) via `<meta>` on both pages; the playground additionally allows the Pyodide CDN, the GitHub raw example files it fetches, and `'wasm-unsafe-eval'`/`'unsafe-eval'` (Pyodide's Emscripten runtime compiles WASM and registers JS interop functions via `eval()` at startup, so both are required for it to load).

## Featured projects

| Project | What it is | Stack | Live | Source |
| --- | --- | --- | --- | --- |
| **StoreFront** | Browser-native storefront: curated catalogue, search & sorting, and a shopping bag persisted between visits. | HTML · CSS · JavaScript modules · Local Storage | [Live](https://storefront-khaki-three.vercel.app/) | [GitHub](https://github.com/ifehdelight/storefront) |
| **TellerX** | ATM simulator with balance checks, deposits, withdrawals, and transfers — focused on transaction states, input handling, and validation feedback. | HTML · CSS · JavaScript | [Live](https://teller-x-atm-simulator.vercel.app/) | [GitHub](https://github.com/ifehdelight/TellerX) |
| **FootScout** | Mobile-first football player search powered by TheSportsDB — photos, clubs, and basic info in a focused interface. | HTML · CSS · JavaScript · TheSportsDB API | [Live](https://footscout-umber.vercel.app/) | [GitHub](https://github.com/ifehdelight/FootScout) |
| **Siteversity** | Content-first digital magazine exploring editorial layouts and modern web app structure. | React · TypeScript · Vite · Tailwind CSS | [Live](https://siteversity.vercel.app/) | [GitHub](https://github.com/ifehdelight/siteversity-magazine) |

## Python Playground

[`playground/python.html`](https://ifehdelight.github.io/playground/python.html) is a small in-browser Python editor for learning by building. The same editor is embedded in the homepage's Python Playground section.

- Python runs **entirely in the browser** via [Pyodide](https://pyodide.org/) (v0.27.8, loaded from CDN) inside a Web Worker — no server round-trip.
- Two modes, switchable at the top of the playground:
  - **Script** — the editor above. Choose a project to load its current `.py` source from [ifehdelight-python-playground](https://github.com/ifehdelight/ifehdelight-python-playground), then open its source on GitHub or edit and run it in the browser. Programs using `input()` read queued responses from the optional input box, one response per line; answers are echoed into the output next to their prompts. Running out of provided lines stops with a plain-language explanation (not a traceback), and the page warns before running when the code's `input()` calls outnumber the provided lines.
  - **Interactive** — a terminal-style REPL (`>>>` / `...` prompts, blank line finishes a block, variables persist between lines until Stop). When a program calls `input()`, its own prompt is shown and the next line you type is the answer, so it behaves like a normal Python environment. Output printed by a statement *before* its `input()` call appears once, after your answer. Reading `sys.stdin` directly is not supported in this mode — use `input()`.
- `stdout` and `stderr` are streamed separately to the output panel, so errors are visually distinct.
- Run / Stop / Clear controls; **Stop** terminates and recreates the worker, so infinite loops can be interrupted (in Interactive mode this also resets the session).
- The editor inserts four spaces on `Tab` instead of moving focus.
- If the runtime fails to load, Run stays disabled and the status line explains the failure instead of silently hanging.

## Tech stack

**This site:** HTML · CSS · vanilla JavaScript — no build step, no dependencies.

**Toolkit presented on the site:**

- **Web foundations** — HTML · CSS · JavaScript
- **Modern frontend** — TypeScript · React · Vite *(in Siteversity)*
- **Styling & interface** — Tailwind CSS · Radix UI · Lucide *(in Siteversity)*
- **Data & persistence** — REST APIs · Local Storage
- **Programming & workflow** — Python · Git · GitHub
- **Learning direction** — Mathematics · Machine Learning · AI *(currently being built — not presented as production experience)*

## Project structure

```
.
├── index.html              # Portfolio homepage
├── css/
│   └── style.css           # All site styles
├── js/
│   └── script.js           # Menu, quick search, scroll reveals, contact form
├── playground/
│   ├── python.html         # Python Playground page
│   ├── python.css          # Playground styles
│   ├── python.js           # Editor UI ↔ worker messaging
│   └── python-worker.js    # Pyodide worker (stdout/stderr streaming)
├── icons/                  # PWA / touch icons (192, 512, apple-touch)
├── favicon.svg
├── site.webmanifest        # PWA manifest
├── robots.txt
├── sitemap.xml
└── LICENSE                 # MIT
```

## Running locally

No build step or `npm install` needed. Serve the folder over HTTP (needed for the playground's Web Worker and ES module import):

```bash
# Python (already available in most environments)
python3 -m http.server 8000
# then visit http://localhost:8000

# — or —
npx serve .
```

Then open:

- Portfolio: `http://localhost:8000/`
- Python Playground: `http://localhost:8000/playground/python.html`

> Opening `index.html` directly via `file://` works for the homepage, but the Python Playground needs HTTP because it loads a module Web Worker.

## Deployment

Hosted on **GitHub Pages** from the `main` branch (repository root). Pushes to `main` deploy automatically — there is no build pipeline to configure.

## Contact

- **Email:** [emmanuelifeh28@gmail.com](mailto:emmanuelifeh28@gmail.com)
- **GitHub:** [@ifehdelight](https://github.com/ifehdelight)
- **X:** [@ifehdelight](https://x.com/ifehdelight)
- **Threads:** [@ifehdelight](https://www.threads.net/@ifehdelight)
- **Instagram:** [@ifehdelight](https://www.instagram.com/ifehdelight/)

## License

[MIT](LICENSE) © 2026 Mbanefo Emmanuel Ifechukwu
