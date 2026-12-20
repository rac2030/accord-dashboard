# Accord — Relationship Dashboard

Accord is a single-page relationship dashboard built with React, TypeScript, Vite, Tailwind CSS, TipTap, and a Tauri v2 desktop wrapper. All lanes, custom statuses, topics, tags, timestamps, and threaded discussions are stored in a single human-readable Markdown (`.md`) file.

![Accord Relationship Dashboard](docs/screenshot.svg)

## Features

- **Single-file Markdown backend**: Load any `.md` file via **Open File** (`Ctrl/Cmd + O`), save changes via **Save Markdown** (`Ctrl/Cmd + S` / `Ctrl/Cmd + Shift + S`), or inspect and edit the raw document in **Markdown Source**.
- **Last-opened file memory & Recent Files menu**: The bundled desktop app remembers the last opened `.md` file on disk (`recents.json` in the OS app data directory) and automatically reopens it on launch. Both the native desktop **File → Open Recent** menu bar and the in-app **Recent Files** dropdown keep up to 10 recent files with one-click switching and removal.
- **Configurable lanes & statuses**: Add, rename, reorder, and delete lanes and custom topic statuses in **Configure Board**.
- **Drag-and-drop board with pinned headers**: Top navigation, filter bar, and lane headers stay fixed while each lane scrolls independently. Drag topics freely across lanes or reorder them within a lane.
- **WYSIWYG Markdown editor**: Edit problem statements and threaded replies with live Markdown shortcuts (`**bold**`, `- `, `1. `, `> `, `[ ] `) or switch to raw Markdown mode.
- **Timestamped threaded discussions**: Every initial problem statement, comment, idea, and nested reply records its exact creation and edit timestamps.
- **Search & filtering**: Combine free-text search, `#tag` search (with autocomplete), priority filtering (`High`, `Medium`, `Low`), and multi-tag filtering.

## Prerequisites

### Web Build
- [Node.js](https://nodejs.org/) 20 or later
- npm (included with Node.js)

### Desktop (Tauri / Linux AppImage) Build
- [Rust toolchain](https://rustup.rs/) (stable)
- On Debian/Ubuntu Linux, install Tauri v2 system dependencies:

  ```bash
  sudo apt-get update && sudo apt-get install -y \
    libwebkit2gtk-4.1-dev libayatana-appindicator3-dev \
    librsvg2-dev libgtk-3-dev patchelf build-essential curl wget file \
    libxdo-dev libssl-dev squashfs-tools libfuse2
  ```

## Web Development & Build

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Start the web development server**

   ```bash
   npm run dev
   ```

   Runs on `http://localhost:3000`.

3. **Type-check and build web assets**

   ```bash
   npm run lint
   npm run build
   ```

   Static assets are emitted to `dist/`. You can preview them with `npm run preview` and remove artifacts with `npm run clean`.

## Desktop (Tauri) Development & AppImage Build

1. **Run the desktop app in development mode**

   ```bash
   npm run tauri:dev
   ```

2. **Build a Linux AppImage locally**

   ```bash
   npm run tauri:build:appimage
   ```

   The generated AppImage is written to:

   ```text
   src-tauri/target/release/bundle/appimage/
   ```

## GitHub Actions CI & Semantic Release Pipeline

The workflow in `.github/workflows/build-appimage.yml` automates **Semantic Versioning** and **Linux AppImage** builds using [Conventional Commits](https://www.conventionalcommits.org/):

- **Commit conventions on `main`**:
  - `fix:`, `perf:`, `refactor:` → **patch** release (`0.1.0` → `0.1.1`)
  - `feat:` → **minor** release (`0.1.0` → `0.2.0`)
  - `feat!:` / `fix!:` or `BREAKING CHANGE:` footer → **major** release (`0.1.0` → `1.0.0`)
- **Automated release flow**: On push to `main` (or manual **Run workflow**), `scripts/semver-release.mjs` computes the next SemVer version, updates `package.json`, `src-tauri/tauri.conf.json`, `src-tauri/Cargo.toml`, and `CHANGELOG.md`, commits and tags `vX.Y.Z`, builds the `.AppImage` with the updated version & changelog baked in, and publishes a GitHub Release with the generated release notes and AppImage binary attached.
- **In-app Changelog**: Click the version number (`v0.1.0`) in the Accord header at any time to open the built-in Changelog overlay.
- **Pull requests**: Every PR targeting `main` type-checks and builds the AppImage artifact without creating a release.

## Markdown Storage Format

Accord serializes the entire dashboard into a single `.md` file containing YAML frontmatter for board configuration (title, lanes, and statuses) followed by Markdown sections for each lane, topic metadata, problem statements, and timestamped threaded comments/ideas. Because it is plain Markdown, your file remains readable and editable in any Markdown editor (such as Obsidian, VS Code, or GitHub).
