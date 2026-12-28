# Present3K

Interactive lesson and presentation platform.

## v0.3.0 — teaching tools and lesson editor

- Slow reveal slides (up to 20 text steps, optional progressively revealed image).
- Image slides with HTTPS links or local raster uploads up to 500 KB, alt text and captions.
- Thinking timer slides (5 seconds to 60 minutes; start, pause, resume and reset).
- Light, dark and science themes; standard, centred and split image layout.
- Compact independently scrolling desktop editor, visual slide markers and drag-to-reorder.
- Presenter blackout (B), fullscreen (F), Space to reveal, and navigation by arrow keys.
- Existing v0.2 lessons migrate in place. Image files are stored within local deck JSON; storage limits apply. Export backups regularly.

### Existing lesson capabilities

- Create, rename, switch between, duplicate and delete local lessons.
- Add, edit, reorder, duplicate and delete slides; a lesson always has at least one slide.
- Title, content, YouTube, webpage, discussion and summary slides.
- Quick webpage slides for SciSims, PostIt3K and SB3K: paste the exact activity URL. Embedding depends on the target's browser policies; a new-tab fallback is provided.
- Presenter mode with keyboard slide navigation (arrows or Page Up/Down), Escape returns to console.
- Local participant preview with anonymous, optional-name and required-name modes; pause submissions.
- Automatic browser storage, explicit save, deck JSON export/import, and separate session-response JSON export. Legacy v0.1 local workspaces migrate without deleting legacy keys.
- Import accepts Present3K deck JSON and earlier session exports, creates new IDs, and excludes responses.
- No account, cloud sync, real participant connections, native PowerPoint/Google Slides import or backend integration yet. Export decks as backups and do not collect real student information in this prototype.

## Development

```sh
npm install
npm test
npm run build
npm run dev
```

React + TypeScript + Vite. The Supabase schema is an unconnected foundation for future live sessions. Decks and sessions are distinct. Before real classroom use, implement authenticated facilitator access and restricted participant RPCs.

## Deployment

GitHub Pages uses the GitHub Actions source, Vite base `/Present3K/`, and the workflow builds and tests on each push to main.

https://scisims3000.github.io/Present3K/
