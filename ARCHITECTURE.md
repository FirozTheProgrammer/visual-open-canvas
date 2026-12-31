# Open-Source Visual Web Builder — Architecture & Engineering Rules

This document defines the non-negotiable architectural invariants for this project. Every AI coding session and human contributor MUST follow these rules before modifying or creating files.

## 1. Core Architectural Invariants

1. **Normalized AST as Single Source of Truth**
   - The editor NEVER mutates raw HTML strings or reads layout state from the DOM.
   - All page elements live in a flat, normalized dictionary: `nodes: Record<string, BuilderNode>`.
   - Parent-child relationships are stored strictly via `parentId` and ordered `childrenIds: string[]`.
   - Maximum tree depth operations (move, duplicate, delete) must always maintain referential integrity between `parentId` and `childrenIds`.

2. **Auto-Layout First, Opt-In Absolute**
   - Default container behavior is Flexbox (`stack`) or CSS Grid (`grid`) using `gap` for spacing.
   - Absolute positioning (`position: 'absolute'`) is opt-in per node and never the default for drag-and-drop.
   - Sizing uses design-tool semantics (`fixed`, `fill`, `hug`, `relative`) compiled deterministically into CSS by `src/utils/resolveStyles.ts`.

3. **Desktop-Down Responsive Inheritance**
   - `desktop` (1440px) is the mandatory base style layer.
   - `tablet` (768px) and `mobile` (390px) store ONLY overridden properties.
   - Deleting a property from `tablet` or `mobile` restores inheritance from the breakpoint above it.

4. **Strict Editor / Canvas Isolation**
   - Editor chrome styles (selection boxes, hover rings, resize handles, drop indicators) MUST live in an overlay layer and NEVER pollute exported HTML/CSS or React code.
   - DOM hooks for canvas hit-testing MUST use explicit `data-*` attributes (e.g., `data-node-id`, `data-artboard-bp`) instead of CSS classes.

5. **Pure Export Output**
   - The compiler (`src/compiler/`) must transform `ProjectDocument` into clean, human-readable HTML5 + CSS (with real `@media` queries and CSS custom properties for tokens) or React + Tailwind JSX with zero runtime dependency on the editor.

---

## 2. Tech Stack

- **Build & UI:** Vite, React 19, TypeScript (`strict: true`, `verbatimModuleSyntax: true`)
- **Editor UI Styling:** Tailwind CSS + Radix UI primitives + Lucide React icons
- **State & History:** Zustand + Immer + Zundo (`temporal` middleware for Undo/Redo)
- **Motion Engine:** Framer Motion (active in Preview / Play mode; bypassed during drag/resize)
- **Local Persistence:** IndexedDB via Dexie.js + `.json` file import/export
- **Export Bundling:** JSZip for one-click static deployment downloads

---

## 3. Directory Structure

```text
src/
├── types/
│   └── builder.ts            # Single source of truth for all TypeScript schemas
├── store/
│   ├── useBuilderStore.ts    # Document state (Zustand + Immer + Zundo undo/redo)
│   └── useEditorUIStore.ts   # Ephemeral UI state (selection, hover, zoom, pan, active tab)
├── utils/
│   ├── resolveStyles.ts      # Breakpoint cascade + sizing mode -> React.CSSProperties
│   ├── treeOps.ts            # Pure helpers: cloneSubtree, isDescendant, getAncestors
│   └── tokenResolver.ts      # Resolves token:color:* / token:text:* references
├── components/
│   ├── editor/               # TopBar, LeftPanel, LayersTree, InsertPanel, TokensPanel
│   ├── canvas/               # InfiniteCanvas, Artboard, NodeRenderer, SelectionOverlay
│   └── inspector/            # LayoutSection, SizeSection, SpacingSection, Typography, etc.
├── compiler/
│   ├── exportHtml.ts         # AST -> Clean semantic HTML5 + CSS + IntersectionObserver JS
│   └── exportReact.ts        # AST -> Clean React + Tailwind JSX
├── storage/
│   └── db.ts                 # Dexie.js IndexedDB persistence & starter templates
└── data/
    └── starterTemplates.ts   # Built-in starter projects & section blocks
```
