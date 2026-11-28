<p align="center">
  <img src="assets/readme-banner.svg" alt="TideBot — Autonomous Multi-Agent Studio" width="100%">
</p>

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-38bdf8.svg?style=flat-square" alt="MIT License"></a>
  <a href="https://github.com/asjames18/tidebot/stargazers"><img src="https://img.shields.io/github/stars/asjames18/tidebot?style=flat-square" alt="GitHub Stars"></a>
  <a href="https://github.com/asjames18/tidebot/releases"><img src="https://img.shields.io/github/v/release/asjames18/tidebot?include_prereleases&style=flat-square" alt="Latest Release"></a>
  <a href="https://openrouter.ai"><img src="https://img.shields.io/badge/BYOM-OpenRouter%20%7C%20OpenAI%20%7C%20Ollama-818cf8.svg?style=flat-square" alt="Bring Your Own Model"></a>
  <a href="https://composio.dev"><img src="https://img.shields.io/badge/Integrations-1%2C500%2B%20Composio%20Tools-34d399.svg?style=flat-square" alt="Composio Tools"></a>
  <a href="https://nodejs.org"><img src="https://img.shields.io/badge/Node.js-%E2%89%A522.22.3-f59e0b.svg?style=flat-square" alt="Node.js >= 22.22.3"></a>
  <a href="#-quick-start"><img src="https://img.shields.io/badge/UI-Obsidian%20Glass%20%2B%20WebGL-c084fc.svg?style=flat-square" alt="WebGL Shaders"></a>
</p>

<p align="center">
  <strong>TideBot</strong> is a self-hosted, open-source <strong>Autonomous Multi-Agent Studio</strong>.<br>
  Deploy persistent AI Operators with <strong>Bring Your Own Model (BYOM)</strong> via OpenRouter, Ollama, vLLM, or xAI, connect <strong>1,500+ external apps</strong> through Composio, and execute real work across local workspace sandboxes and full Linux cloud desktops.
</p>

<p align="center">
  <a href="#-download">Download</a> ·
  <a href="#-key-features">Key Features</a> ·
  <a href="#-architecture">Architecture</a> ·
  <a href="#-quick-start">Quick Start</a> ·
  <a href="#-bring-your-own-model-byom">Bring Your Own Model</a> ·
  <a href="#-built-in-operator-tools">Built-in Tools</a> ·
  <a href="AGENTS.md">AGENTS.md</a>
</p>

<p align="center">
  Built by <a href="https://melanatedintech.com">Melanated in Tech</a>
</p>

---

## ✨ Key Features

### 🧠 Bring Your Own Model (First-Class OpenRouter & Local LLM Support)
- **Hot-Swappable Model Engine**: Switch between **OpenRouter** (`https://openrouter.ai/api/v1`), **Custom OpenAI-Compatible Endpoints** (Ollama, LM Studio, vLLM, Groq, Together), and **xAI Responses API** directly from the UI without restarting the server.
- **Per-Operator Model Overrides**: Assign specialized models per Operator (e.g., `anthropic/claude-3.7-sonnet` for coding, `google/gemini-2.5-pro` for 1M-context research, `deepseek/deepseek-r1` for reasoning, or `openrouter/free` to route to available free models).
- **Live Chain-of-Thought Drawer**: Streams `delta.reasoning` in real time into a collapsible **Thought Process** drawer with per-turn latency and model telemetry badges.

### 🔌 1,500+ Connected Apps via Composio
- **OAuth App Marketplace**: Connect Gmail, Google Calendar, GitHub, Slack, Notion, Linear, Jira, Google Drive, and 1,500+ toolkits via Composio's managed OAuth flow.
- **Granular Approval Firewall**: Read-only operations execute seamlessly; state-mutating actions pause the turn and render an interactive **Approval Card** (`Allow Once`, `Always Allow`, `Deny`).

### 🖥️ Dual Execution Sandbox (Local Workspace + Orgo Cloud Linux VM)
- **Local workspace**: Each Operator gets a directory (`data/workspaces/<botId>/`) for `save_file`, `read_file`, and `list_files` without a cloud VM. Local `shell` execution also requires Linux with working Bubblewrap (`bwrap`). If Bubblewrap is missing or its isolation check fails, TideBot refuses the command rather than running it unsandboxed.
- **Full Cloud Linux Desktops (Orgo)**: When `ORGO_API_KEY` is configured, Operators can spin up and control isolated X11 Linux desktops with persistent Chrome profiles, live screenshots, mouse/keyboard automation, and an interactive **noVNC Live Viewer** (`Watch` or `Take Control`).

### 🎨 Obsidian Glass UI & Real-Time WebGL Shaders
- **5 Procedural GLSL Shaders**: Hardware-accelerated, zero-dependency WebGL fragment shaders (`Aurora`, `Plasma`, `Obsidian`, `Vortex`, `Grid`) capped at 30 FPS and `0.6x` resolution scaling with automatic `IntersectionObserver` pause when off-screen.
- **Command & Model Palette (`⌘K`)**: Search across Operators, messages, memories, and tasks, switch models on the fly, clone Operators, or export conversations to Markdown.
- **Interactive `/` Slash Palette**: Type `/search`, `/fetch`, `/file`, `/draft`, `/task`, `/routine`, `/apps`, `/models`, `/fast`, `/deep`, or `/clear` right in the composer.

---

## 🏗 Architecture

```mermaid
flowchart TB
  subgraph Client["Web Studio (React 19 + Zustand + WebGL GLSL)"]
    UI["Obsidian Glass Shell & ShaderCanvas"]
    Chat["Streaming Transcript + CoT Reasoning Drawer"]
    Cmd["⌘K Command Palette & / Slash Composer"]
    Lib["Workspace Library (Inline Markdown/Code Editor)"]
  end

  subgraph Server["TideBot Runtime Server (Node.js + Hono + SQLite + SSE)"]
    Loop["Serial Per-Operator Agent Loop (loop.ts)"]
    LLM["Unified BYOM Engine (llm.ts)"]
    Tools["Built-in Tool Executor & Policy Firewall (tools.ts)"]
    Cron["Cron Routines, Event Triggers & Proactive Check-ins"]
    DB[("SQLite WAL Database\n(data/grokbot.db)")]
  end

  subgraph Providers["External Providers & Sandboxes"]
    OR["OpenRouter / Ollama / vLLM / xAI"]
    Comp["Composio Tool Router (1,500+ Apps)"]
    LocalFS["Local Workspace Sandbox\n(data/workspaces/<botId>)"]
    OrgoVM["Orgo Linux Cloud Desktop (noVNC)"]
  end

  UI --> Chat
  Cmd --> Loop
  Lib --> Tools
  Chat <-->|"SSE Stream (/api/events)"| Loop
  Loop --> LLM
  Loop --> Tools
  Loop --> DB
  Cron --> Loop
  LLM -->|"Chat Completions / Responses"| OR
  Tools -->|"OAuth & Meta-Tools"| Comp
  Tools --> LocalFS
  Tools -->|"X11 GUI & Chrome"| OrgoVM
```

---

## ⬇️ Download

Prebuilt desktop apps with automatic updates — no Node.js required:

| Platform | Download |
| :--- | :--- |
| Windows 10/11 | `TideBot-Setup-<latest>.exe` |
| macOS (Apple Silicon) | `TideBot-<latest>-arm64.dmg` |
| macOS (Intel) | `TideBot-<latest>.dmg` |
| Linux | `.AppImage` or `.deb` |

**Grab the latest build from [Releases](https://github.com/asjames18/tidebot/releases).** Development builds are published automatically on every push to `main` as prereleases — there is no stable 1.0 release yet. Installed apps check for updates and prompt you when a new build is available.

> **Note (unsigned builds):** installers are not yet code-signed. Windows SmartScreen shows a one-time *unknown publisher* warning — click **More info → Run anyway**. On macOS, right-click the app and choose **Open** the first time. Prefer building from source? Follow [Quick Start](#-quick-start) below.

---

## 🚀 Quick Start

### 1. Prerequisites

**Desktop app** — no Node.js required. One download per platform:

| Platform | Download size* |
| :--- | :--- |
| Windows 10/11 | ~107 MB (`.exe`) |
| macOS (Apple Silicon) | ~124 MB (`.dmg`) |
| macOS (Intel) | ~128 MB (`.dmg`) |
| Linux (64-bit) | ~131 MB (`.AppImage`) or ~100 MB (`.deb`) |

\* Installer sizes from the v1.0.0-dev.78 prerelease. Allow a few hundred MB free for the installed app, its database, and Operator workspaces, which grow with use.

**From source** — Node.js 22.22.3+ and `npm`, plus `git`. A built checkout is about 300 MB on disk (dependencies included; measured at 261 MB for `node_modules` plus ~2 MB of built output). The server idles at roughly 115 MB of RAM in a local smoke test; 2 GB of free RAM is comfortable headroom for the server plus the desktop app.

**Docker path** — Docker with the Compose plugin. The image runs the same server, so the same RAM and disk guidance applies; see [Self-host TideBot](docs/self-host.md).

**Linux only** — the Operator shell tool runs commands inside [Bubblewrap](https://github.com/containers/bubblewrap) (`bwrap`). Without a working `bwrap`, the shell tool refuses to run commands (`server/src/lib/sandbox.ts`). Install it from your distro before relying on shell access: `sudo apt install bubblewrap` (Debian/Ubuntu), `sudo dnf install bubblewrap` (Fedora), or `sudo pacman -S bubblewrap` (Arch). The desktop app needs it too — it bundles the same server.

### 2. Clone & Install

```bash
git clone https://github.com/asjames18/tidebot.git
cd tidebot
npm install
cp .env.example .env
```

> **Note (npm 12+):** `npm install` may print a warning that install scripts for `better-sqlite3` and `esbuild` were skipped by `allowScripts`. Both ship prebuilt binaries, so `dev`, `build`, and `test` work without extra approvals.

### 3. Configure `.env` (Sign-In First, Keys Optional)

Before opening the studio from source, enable at least one sign-in method in `.env` — `.env.example` leaves all sign-in methods disabled by default:
- **Recommended (local password sign-in):** set `STUDIO_EMAIL` and a non-empty `STUDIO_PASSWORD` (signs you in as the verified studio administrator so you can save shared settings in the UI).
- **Local-only dev shortcut:** uncomment `DEV_LOGIN=1` for instant passwordless email sign-in (read-only for shared studio settings; never enable in production).
- **Google sign-in:** set `COMPOSIO_API_KEY` and `STUDIO_ADMIN_EMAIL` to your Google account email.

You can add model API keys in `.env` now, or start the server first and paste them into **Settings → Models & OpenRouter** in the web UI. If you were signed in before upgrading, sign in again.

In the desktop app, select **Create local account** to choose your own email and password. The first local account manages provider settings for that installation unless a studio administrator is configured. Use **Settings → Connected apps** for your Composio key, **Models & OpenRouter** for model providers, and **Setup** for Orgo. Other local accounts can use their own personal OpenRouter keys.

On the first sign-in without a model, TideBot opens **Settings → Setup**. Use **Connect and test OpenRouter** to verify a key before saving it, or continue without a model to explore the studio. Studio administrators can choose a shared OpenAI-compatible model in **Models & OpenRouter** and configure optional app, cloud desktop, and voice services. A local model must already be running at the address you enter.

To add another user to a shared, self-hosted studio, open **Settings → Account** and create an invite code for their email. They redeem it on the sign-in screen, choose their own password, and add a key under **Settings → Models & OpenRouter**. The code expires after 24 hours and can be used once. Personal accounts use their own OpenRouter key for conversations, routines, and memory processing. Voice through the studio's xAI account is unavailable in personal OpenRouter mode.

| Variable | Required | Description |
| :--- | :---: | :--- |
| `STUDIO_EMAIL` | Local Sign-In | Email address for local password sign-in (defaults as studio admin) |
| `STUDIO_PASSWORD` | Local Sign-In | Password for local sign-in (password sign-in stays disabled while empty) |
| `STUDIO_ADMIN_EMAIL` | Optional | Verified studio administrator email (defaults to `STUDIO_EMAIL`; set for Google sign-in) |
| `LLM_PROVIDER` | No | `openrouter` (default), `custom`, or `xai` |
| `OPENROUTER_API_KEY` | Recommended | OpenRouter key (`sk-or-v1-...`) for 250+ frontier & free models |
| `OPENROUTER_MODEL` | No | Default model ID (e.g., `openrouter/free` or `openrouter/auto`) |
| `LLM_BASE_URL` | Optional | Custom OpenAI-compatible base URL (e.g., `http://localhost:11434/v1` for Ollama) |
| `COMPOSIO_API_KEY` | Optional | Composio key (`ak_...`) for 1,500+ OAuth app integrations |
| `ORGO_API_KEY` | Optional | Orgo key (`sk_live_...`) for cloud Linux desktops (falls back to local workspace if omitted) |
| `SESSION_SECRET` | Recommended | Random 32-byte hex secret (`openssl rand -hex 32`) |
| `DEV_LOGIN` | Local Dev | Set to `1` to enable instant local email sign-in |

> **Hot-Reloading `.env`**: TideBot watches `.env` by modification timestamp (`mtimeMs`). Any key added or updated in `.env` or via the Settings UI takes effect **immediately** without restarting the server.

### 4. Start Development Servers

Run the backend and frontend in two terminals:

```bash
# Terminal 1 — Backend API & Agent Runtime (http://localhost:8787)
npm run dev -w server

# Terminal 2 — Web Studio (http://localhost:5173)
npm run dev -w web
```

Then open **[http://localhost:5173](http://localhost:5173)**.

### Production Build

```bash
npm run typecheck
npm run build
npm start
```

In production mode (`npm start`), the Hono server serves both the compiled SPA and `/api/*` on `http://localhost:8787`. See [Self-host TideBot](docs/self-host.md) for Docker Compose, persistent data, and desktop and phone access.

### Health check

```bash
npm run doctor
```

Reports the running server's Node version, whether the database file is readable/writable, whether Bubblewrap sandboxing is available (Linux only — local shell commands are refused without it), and which provider keys are configured — as yes/no flags, never the keys themselves. It needs the server running (`npm run dev -w server` or `npm start`). The same detail is available as JSON at `GET /api/health?detail=1`; plain `/api/health` still returns just `{ "ok": true }`.

---

## Runs, research, and projects

- Open a bot's **Details → Runs** to review chat and routine runs, pending approvals, and saved files. **Save as routine** opens the routine editor with the original request.
- Choose **New research** in Runs to edit a plan and select public links or local Library files. TideBot sends their excerpts to your configured model and saves the cited Markdown report in the Library.
- Open **Settings → Projects** to share instructions and text reference files with the bots you assign.
- In the desktop app, open **Git Review** from the application menu or an existing run. Choose a local repository to inspect staged and working-tree changes. **New worktree** creates a separate directory and branch from the current commit so work can start without disturbing your existing changes.

## 🧰 Built-in Operator Tools

Every TideBot Operator has access to structured built-in tools alongside any connected Composio apps:

| Tool Name | Category | Description |
| :--- | :--- | :--- |
| `web_search` | Web Research | Searches the live web and returns structured titles, URLs, and snippets. |
| `fetch_webpage` | Web Research | Fetches any `https://` URL and extracts clean readable text/JSON in `<1s`. |
| `save_file` | Workspace Library | Saves markdown reports, notes, CSVs, or code to the Operator's Library. |
| `read_file` / `list_files` | Workspace Library | Reads and lists files inside the Operator's Library workspace. |
| `shell` | Execution | Runs bash commands, scripts, and CLIs inside the local workspace or cloud VM. |
| `draft_message` | Communication | Renders an interactive **Email / Slack / Message Draft Card** in chat for review. |
| `ask_user` | Human-in-the-Loop | Renders a multiple-choice **Question Card** and pauses until answered. |
| `create_task` / `update_task` | Project Management | Tracks multi-step work on the **Operator Tasks Command** board. |
| `create_routine` / `create_event_routine` | Automation | Schedules recurring 5-field cron jobs or Composio webhook event triggers. |
| `remember` / `recall` | Long-Term Memory | Stores and retrieves durable facts across conversations. |
| `send_to_bot` / `spawn_subagent` | Multi-Agent | Delegates subtasks to teammate Operators or parallel helper subagents. |
| `computer_*` / `open_browser` | Cloud Desktop | Full X11 screen screenshot, click, type, scroll, drag, and persistent Chrome (when `ORGO_API_KEY` is configured). |

---

## ⌨️ Keyboard Shortcuts & Slash Commands

| Shortcut / Command | Action |
| :--- | :--- |
| `⌘K` / `Ctrl+K` | Open **TideBot Command & Model Palette** |
| `⌘I` / `Ctrl+I` | Focus message composer |
| `⌘B` / `Ctrl+B` | Toggle left Operator dock |
| `⇧⌘,` / `Ctrl+Shift+,` | Toggle right Operator Inspector & Library panel |
| `⌘,` / `Ctrl+,` | Open **TideBot Studio Settings & BYOM** |
| `Alt+N` / `⇧⌘O` | Deploy a new Operator |
| `/search`, `/fetch`, `/file`, `/draft` | Insert structured tool prompts in the composer |
| `/fast` / `/deep` | Switch active Operator between `Low` (fastest) and `High` (deep CoT) reasoning effort |
| `/apps` / `/models` / `/clear` | Open Composio Marketplace, BYOM Settings, or reset conversation |

---

## 📂 Repository Structure

```text
tidebot/
├── server/
│   └── src/
│       ├── agent/
│       │   ├── llm.ts          # Unified OpenRouter, Custom OpenAI & xAI engine
│       │   ├── loop.ts         # Per-Operator serial turn queue, tool runner & approvals
│       │   ├── tools.ts        # Built-in tools, local sandbox & Orgo desktop bridge
│       │   ├── memory.ts       # Idle memory consolidation & history compaction
│       │   ├── prompt.ts       # Dynamic system prompt builder
│       │   ├── rooms.ts        # Multi-Operator war room router
│       │   └── subagents.ts    # Parallel helper subagent lifecycle
│       ├── composio.ts         # Live Composio v3.1 catalog, OAuth & tool router
│       ├── computer.ts         # Orgo VM lifecycle & multi-screen lease manager
│       ├── routes.ts           # Core REST & SSE API routes
│       ├── routes-config.ts    # BYOM config, skills, library files & memory APIs
│       └── db.ts               # SQLite WAL schema & migrations
├── web/
│   └── src/
│       ├── components/
│       │   ├── ShaderCanvas.tsx    # 5 procedural WebGL GLSL background shaders
│       │   ├── ChatView.tsx        # Chat header, live model switcher & transcript host
│       │   ├── Transcript.tsx      # Grouped bubbles, CoT reasoning drawer & telemetry
│       │   ├── Composer.tsx        # Auto-grow input, / slash palette & footer bar
│       │   ├── config/             # BYOM settings, Library editor & Tasks Command view
│       │   └── modals/             # ⌘K palette, Composio marketplace & Operator modals
│       ├── avatar/BotAvatar.tsx    # Holographic 3D geometric Operator cores
│       └── styles/                 # Obsidian Glass dark & Alabaster light CSS tokens
├── desktop/                   # Electron app (icon ships from web/public/icon-512.png)
├── website/                    # Static landing page for tidebot.melanatedintech.com
├── docs/                       # Architecture, local-model, Orgo & Composio guides
├── tests/                      # Node test suite (run with `npm test`)
├── scripts/                    # Repo maintenance scripts
├── assets/                     # README banner, social preview & app icon source
├── AGENTS.md                   # Architecture & contributor guide for AI coding agents
└── .env.example                # Environment variable template
```

---

## 🤝 Contributing

Contributions are welcome — bug reports, docs, new Operator tools, provider integrations, UI polish. Great first contributions: an OpenRouter/Ollama model cookbook entry, a Composio tool example, or a WebGL shader preset.

1. Read [CONTRIBUTING.md](CONTRIBUTING.md) for environment setup, branch naming, and the PR checklist. See [CHANGELOG.md](CHANGELOG.md) for what changed recently.
2. Fork the repository and create a feature branch (`git checkout -b feat/amazing-capability`).
3. Run verification before committing:
   ```bash
   npm run typecheck && npm run build && npm test
   ```
4. Ensure no secrets, `.env` files, or SQLite `.db` files are staged.
5. Open a Pull Request describing **what changed and how to verify it**.

- 🏗 Architecture and agent-runtime invariants: [`AGENTS.md`](AGENTS.md)
- 🐛 Found a security issue? Please report privately per [SECURITY.md](SECURITY.md) — do not open a public issue.
- 💬 Questions & ideas: [open a Discussion](https://github.com/asjames18/tidebot/discussions).
- 📜 Community standards: [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md).
- 📦 Third-party notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) — licenses for bundled work.
- 🗺️ Roadmap: [ROADMAP.md](ROADMAP.md) — where TideBot is headed, phase by phase.

---

## 📄 License

Released under the [MIT License](LICENSE).
