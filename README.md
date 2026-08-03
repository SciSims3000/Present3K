# Present3000

Interactive presentation and collaboration platform.

## Version 0.1.0 foundation

This build establishes the project architecture and demonstrates:

- reusable slide decks;
- facilitator console and clean 16:9 presenter view;
- title, YouTube, webpage, discussion and summary slides;
- anonymous, optional-name and named discussion modes;
- sticky-note responses grouped by slide;
- previous/next sequencing;
- local browser recovery;
- JSON export;
- Supabase/PostgreSQL schema for multi-device sessions.

## Run locally

```bash
npm install
npm run dev
```

Open the local address shown by Vite.

## Current status

The interface currently runs in local demonstration mode. The right-hand participant panel simulates a participant device. The database schema is included, but Supabase credentials and network services are not yet wired into the React data layer.

## Architecture

- React + TypeScript + Vite
- Supabase-ready PostgreSQL data model
- Separate reusable `Deck` and live `Session` concepts
- Responses belong to a specific session and slide
- Identity mode is controlled per interactive slide

## Anonymous mode

Anonymous responses do not require or display a name. In the production backend, participant limits should use a one-way hashed temporary browser token. The token must not contain a name, email address or other direct identifier.

## Embeds

YouTube links are converted to privacy-enhanced `youtube-nocookie.com` embeds. General webpages use an iframe with a visible open-in-new-tab fallback because many sites prohibit embedding through browser security headers.

## Next implementation milestone

1. Connect Supabase client and environment variables.
2. Add facilitator sign-in.
3. Create decks and slides in the editor.
4. Start a live session and generate a room code.
5. Add a standalone participant route.
6. Subscribe to session, slide and response changes through Supabase Realtime.
7. Add moderation: pin, hide, delete and pause submissions.

## Deploying to GitHub Pages

This repository is configured for automatic deployment to the project site:

`https://scisims3000.github.io/Present3K/`

1. Upload all project files, including `.github/workflows/deploy-pages.yml`.
2. Commit and push them to the `main` branch.
3. In **GitHub → Settings → Pages**, select **GitHub Actions** as the source.
4. Open the **Actions** tab and wait for **Deploy Present3K to GitHub Pages** to complete.

The Vite `base` path is set to `/Present3K/`, so built JavaScript and CSS assets resolve correctly on the project Pages URL.
