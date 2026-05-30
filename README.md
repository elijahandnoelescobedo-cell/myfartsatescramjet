# Scramjet Proxy — EdgeOne Pages

A full web proxy powered by [Scramjet](https://github.com/MercuryWorkshop/scramjet), deployable on **EdgeOne Pages** for free.

Supports Google, YouTube, Reddit, Twitter/X, Discord, Spotify, and more.

---

## 🚀 Deploy to EdgeOne Pages

### Step 1 — Push to GitHub

1. Create a new GitHub repository (public or private).
2. Upload all the files in this folder to it, keeping the folder structure intact:

```
scramjet-proxy/
├── public/
│   ├── index.html
│   └── sw.js
├── functions/
│   └── wisp/
│       └── [[path]].js
├── build.js
├── server.js
├── package.json
└── edgeone.json
```

### Step 2 — Sign up / log in to EdgeOne Pages

Go to → **https://edgeone.ai/pages**

Sign in with a Tencent Cloud account (or create one — it's free).

### Step 3 — Create a new Pages project

1. Click **"Create Project"**
2. Click **"Connect to GitHub"** and authorize EdgeOne
3. Select your repository
4. Configure the build settings:

| Setting | Value |
|---|---|
| **Build Command** | `npm install && node build.js` |
| **Output Directory** | `public` |
| **Node.js Version** | 20 |

5. Click **"Deploy"**

EdgeOne will install dependencies, run `build.js` (which copies Scramjet's JS/WASM assets into `/public`), and deploy everything.

### Step 4 — Done!

Your proxy will be live at a URL like:
```
https://your-project-name.edgeone.site
```

---

## 🏠 Run Locally

```bash
npm install
node build.js   # copies Scramjet assets to /public
node server.js  # starts on http://localhost:8080
```

Then open http://localhost:8080

---

## 📁 File Guide

| File | Purpose |
|---|---|
| `public/index.html` | The proxy homepage UI |
| `public/sw.js` | Scramjet service worker (intercepts requests) |
| `functions/wisp/[[path]].js` | EdgeOne edge function — Wisp WebSocket server |
| `build.js` | Copies Scramjet/BareMux/libcurl assets to `/public` |
| `server.js` | Local Node.js server with Wisp support (not used on EdgeOne) |
| `package.json` | npm dependencies |
| `edgeone.json` | EdgeOne build config |

---

## ⚠️ Notes

- **Do not host on datacenter IPs** if you want CAPTCHA / YouTube to work reliably.
- Scramjet is an AGPL-3.0 licensed project by [MercuryWorkshop](https://github.com/MercuryWorkshop).
- Use responsibly and in accordance with your local laws.
