# ⚡ SpeedReader X

A high-performance, premium Single Page Application (SPA) designed for Rapid Serial Visual Presentation (RSVP) reading. SpeedReader X aligns words to their **Optimal Recognition Point (ORP)**, allowing you to absorb information up to 3x faster by eliminating eye movement.

![Premium Design](https://img.shields.io/badge/Design-Premium-blue-style=for-the-badge)
![Fast](https://img.shields.io/badge/Performance-Ultra--Fast-blue-style=for-the-badge)
![Offline](https://img.shields.io/badge/Privacy-100%25_Local-green-style=for-the-badge)

## ✨ Features

- **Optimal Recognition Point (ORP)**: Highlighting the "pivot" letter in red to minimize fixations.
- **Universal File Support**: Import and process PDF, DOCX, TXT, Markdown, and HTML locally.
- **100% Privacy**: All processing happens in your browser. No data ever leaves your device.
- **Fully Air-Gapped**: All 3rd party libraries, workers, and fonts are bundled. Works perfectly without an internet connection once deployed.
- **Premium UI/UX**:
  - Dark/Light mode support.
  - Glassmorphic design with dynamic background gradients.
  - Responsive layout for mobile and desktop.
  - Keyboard shortcuts for power users (Space, Arrows).
- **Customizable Speed**: Range from 100 to 1500 words per minute (WPM).

## 🛠️ Tech Stack

- **Core**: React 19 + Vite
- **Styling**: Tailwind CSS v4 (Glassmorphism + Modern Gradients)
- **Icons**: Lucide React
- **Fonts**: Outfit (UI) & JetBrains Mono (Reader) - *Self-hosted via @fontsource*
- **Engines**: 
  - `pdfjs-dist` for local PDF parsing.
  - `mammoth` for local DOCX parsing.

## 🚀 Getting Started

### Installation

```bash
# Clone the repository
git clone <your-repo-url>

# Install dependencies
npm install
```

### Development

Run the development server with Hot Module Replacement (HMR):

```bash
npm run dev
```

### Production Build

Compile the project into highly optimized static assets in the `dist/` folder:

```bash
npm run build
```

### Local Testing

To test the production build locally exactly as it will behave when deployed:

```bash
npm run preview
```

## ⌨️ Keyboard Shortcuts

| Key | Action |
| :--- | :--- |
| **Space** | Play / Pause |
| **Arrow Left** | Rewind 10 words |
| **Arrow Right** | Fast-forward 10 words |
| **Arrow Up** | Increase speed (+50 WPM) |
| **Arrow Down** | Decrease speed (-50 WPM) |

## 📦 Deployment

Since this is a static frontend-only project, you can deploy the `dist/` folder to any static hosting provider:

- GitHub Pages
- Vercel / Netlify
- AWS S3 / CloudFlare Pages
- Local Intranet (Works offline)

## 🐳 Dokploy Deployment

SpeedReader X is ready for deployment via [Dokploy](https://dokploy.com/).

### Deployment Steps

1.  **Create a New Application**: In your Dokploy dashboard, select "Create Application".
2.  **Connect Repository**: Connect your Git repository.
3.  **Build Type**: Select **Dockerfile**.
4.  **Configuration**:
    *   Dokploy will automatically detect the `Dockerfile` and `nginx.conf`.
    *   No environment variables are required.
5.  **Deploy**: Click "Deploy" and Dokploy will build the image and serve it via Nginx.

The included `nginx.conf` ensures that:
*   Single Page Application (SPA) routing works (reloading on any sub-path redirects to `index.html`).
*   Static assets (fonts, JS, CSS) are served with long-term cache headers.

Developed with ❤️ by Antigravity
