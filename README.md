# Visual Open Canvas

An open-source, local-first visual web builder designed around a **normalized AST**, **auto-layout first Flexbox/Grid**, **desktop-down responsive inheritance**, and **zero-runtime production exports**.

Built with React 19, TypeScript, Vite, Tailwind CSS, Zustand + Immer + Zundo, Dexie.js (IndexedDB), and JSZip.

---

## Features

- **Infinite Multi-Breakpoint Canvas** — Side-by-side (`1440px` Desktop, `768px` Tablet, `390px` Mobile) or single-artboard editing with smooth pan/zoom, live inline text editing, drag-to-reorder, and 8-handle resizing.
- **Framer-Style Visual Inspector** — Modular controls for Layout (Flex/Grid, 9-dot Align/Justify matrix, Gap), Sizing (`Fixed` / `Fill` / `Hug` / `Relative`), Spacing (unified/split with `Alt` pair & `Shift` all-sides scrubbing), Typography (Google Fonts auto-injection + Text Style tokens), Appearance (Solid / Gradient / Image fills, Opacity, Border, 4-corner Radius, Box Shadows, Backdrop Blur), and semantic HTML Props.
- **Full Design Tokens** — Create, rename, live-edit, and delete both **Color Tokens** (`token:color:*`) and **Text Style Tokens** (`token:text:*`). Updates cascade across all breakpoints and components immediately.
- **Interactive States & Pure CSS Motion** — Style `Default`, `Hover`, and `Active` states with live canvas preview and transition timing. Zero-dependency CSS keyframe + `IntersectionObserver` scroll/load animations with `prefers-reduced-motion` support and one-click **Play Preview**.
- **Reusable Components** — Turn any unlocked frame, stack, or button into a reusable master component, drop instances anywhere, customize exposed text/image/link overrides per instance, or detach cleanly back into local nodes.
- **Multi-Page & SEO Settings** — Manage multiple pages with custom URL slugs, `<title>`, meta description, and Open Graph image tags.
- **Production Export Studio** — Compile directly to:
  - Clean semantic **HTML5 + CSS** (real `@media` queries, CSS custom properties, `:hover`/`:active`, vanilla `motion.js`, zero editor attributes)
  - Readable **React + Tailwind CSS JSX**
  - Ready-to-deploy multi-page **Static Site `.zip`** (Vercel / Netlify / GitHub Pages)
  - Portable **`.visual-open-canvas.json`** project file
- **Isolated Full-Screen Preview** — Runs your real compiled HTML/CSS inside a sandboxed `<iframe srcDoc>` with Desktop/Tablet/Mobile viewport toggles, page switcher, and animation replay.
- **Local-First Persistence & Templates** — Auto-saves to browser IndexedDB via Dexie.js with a Projects Dashboard featuring **Blank**, **SaaS Landing**, **Developer / Designer Portfolio**, and **Creative Agency** starter templates.

---

## Core Architectural Invariants

See [ARCHITECTURE.md](./ARCHITECTURE.md) for full details:

1. **Normalized AST as Single Source of Truth** — Flat `nodes: Record<string, BuilderNode>` dictionary; zero DOM layout scraping or raw HTML mutation.
2. **Auto-Layout First, Opt-In Absolute** — Flexbox/Grid by default with design-tool sizing semantics (`fixed`, `fill`, `hug`, `relative`).
3. **Desktop-Down Responsive Inheritance** — `desktop` is the base layer; `tablet` and `mobile` store sparse overrides only.
4. **Strict Editor / Canvas Isolation** — Selection rings, resize handles, and drop indicators live in an overlay layer and never enter exported code.
5. **Pure Export Output** — Zero runtime dependency on the editor or component registry.

---

## Keyboard Shortcuts

| Shortcut | Action |
| --- | --- |
| `⌘Z` / `Ctrl+Z` | Undo |
| `⇧⌘Z` / `Ctrl+Shift+Z` / `Ctrl+Y` | Redo |
| `⌘D` / `Ctrl+D` | Duplicate selected node |
| `Backspace` / `Delete` | Delete selected non-root unlocked node |
| `Double-click` text/button/link | Inline edit text on canvas |
| `Alt` + scrub/edit spacing | Sync opposite sides (Top+Bottom or Left+Right) |
| `Shift` + scrub/edit spacing | Sync all 4 sides simultaneously |
| `Esc` | Cancel drag/edit, exit Preview Mode, or clear selection |

---

## Local Development

```bash
npm install
npm run dev
```

Type-check and build for production:

```bash
npm run build
npm run preview
```

---

## Project Structure

```text
src/
├── types/builder.ts         # Single source of truth for all AST & token schemas
├── store/                   # Zustand + Immer + Zundo stores (document & UI state)
├── utils/                   # Style compiler, token resolver, motion, component ops, sanitizer
├── compiler/                # Zero-runtime HTML5/CSS, React/Tailwind JSX, and JSZip exporters
├── storage/db.ts            # Dexie.js IndexedDB persistence & auto-save hook
├── data/                    # Built-in section blocks & 3 starter templates
└── components/
    ├── canvas/              # InfiniteCanvas, Artboard, NodeRenderer, SelectionOverlay
    ├── editor/              # TopBar, LeftPanel, PagesPanel, LayersTree, InsertPanel, TokensPanel, Modals
    └── inspector/           # Modular framer-style visual inspector sections (< 300 lines each)
```

---

## Contributing

Contributions are welcome! Please follow the invariants in [ARCHITECTURE.md](./ARCHITECTURE.md), keep component files modular and under 300 lines, and ensure `npm run build` passes with zero TypeScript errors before submitting a pull request.

## License

[MIT](./LICENSE)
