# FTTH & ISP Intern Training Hub

This project is a React + TypeScript frontend built with Vite. The existing training content, components, styling, and assets are kept unchanged.

## Run locally

**Prerequisite:** Node.js 22 or later.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (normally `http://localhost:3000`).

## Build locally

```bash
npm run build
npm run preview
```

The production build is generated in `dist/`.

## Deploy to Vercel

1. Extract this ZIP and push the project folder to a GitHub repository.
2. In Vercel, choose **Add New → Project** and import that repository.
3. Vercel detects Vite. Confirm these settings if they are not detected automatically:
   - Framework Preset: **Vite**
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Install Command: `npm install`
4. Select **Deploy**. No environment variables are required for the current app code.

The included `vercel.json` configures the Vite build output and sends application routes to `index.html`, which supports client-side navigation on refresh. The `.nvmrc` file selects Node.js 22.

## About Python and JavaScript

The current application is a browser-based React app written in TypeScript/TSX (typed JavaScript). There is no Python backend in the supplied project, and no Python API is needed for the current frontend-only features. A Python backend should only be added if the app later needs server-side functionality.
