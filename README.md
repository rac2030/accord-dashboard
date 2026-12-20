# Accord — Relationship Dashboard

Accord is a single-page relationship dashboard built with React, TypeScript, Vite, Tailwind CSS, TipTap, and a Tauri v2 desktop wrapper. All lanes, custom statuses, topics, tags, timestamps, and threaded discussions are stored in a single human-readable Markdown (`.md`) file.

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
    libwebkit2gtk-4.1-dev libappindicator3-dev libayatana-appindicator3-dev \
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

## GitHub Actions CI Pipeline

The workflow in `.github/workflows/build-appimage.yml` automatically builds the Linux AppImage on `ubuntu-22.04` whenever you:
- Push to `main` or open a pull request targeting `main` (uploads `accord-linux-appimage` as a build artifact)
- Push a version tag matching `v*` (also attaches the `.AppImage` to a GitHub Release)
- Trigger it manually via **Actions → Build Linux AppImage → Run workflow**

## Markdown Storage Format

Accord serializes the entire dashboard into a single `.md` file containing YAML frontmatter for board configuration (title, lanes, and statuses) followed by Markdown sections for each lane, topic metadata, problem statements, and timestamped threaded comments/ideas. Because it is plain Markdown, your file remains readable and editable in any Markdown editor (such as Obsidian, VS Code, or GitHub).
