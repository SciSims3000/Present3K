# Present3K

Interactive lesson and presentation platform.

## v0.3.1 — Year 7 demonstration lesson

Choose **+ Year 7 demo** to add an independent, editable copy of **Year 7.1 — What causes Moon phases?** to My lessons. Existing lessons and responses are retained. Each click creates a separate copy; export the lesson to share it.

Suggested 40–50 minute sequence:

- 5 min: provocation and learning goals.
- 8 min: compare NASA Moon images, make an independent prediction and discuss.
- 12–15 min: investigate in Moon Phase Lab; identify full, new and quarter phases.
- 10 min: reveal the explanation in steps and apply it to sketches; contrast phases with eclipses.
- 5–10 min: retrieve without notes and complete the exit ticket.

Use Participant preview to rehearse responses on the teacher device. In a real class, collect student answers verbally or on paper for now; live student connections are not yet implemented. Images and the simulation require internet access. NASA imagery is shown as supplied, so its orientation may differ from an Australian observer's view.

Resources: [NASA Moon Phases](https://science.nasa.gov/moon/moon-phases/) and [SciSims Moon Phase Lab](https://scisims3000.github.io/SciSims/EarthSims/MoonPhaseLab/).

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
