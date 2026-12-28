# Present3K

Interactive lesson and presentation platform.

## v0.4.1 — classroom joining and synthetic rehearsal

- QR code generated locally in the teacher browser; no third-party QR service or student data transfer. The normal room code and join link remain available.
- Approved facilitators can select **Run 30-student rehearsal** before opening a lesson room. This creates a separate two-slide synthetic room, joins 30 random participant identities in batches of five, checks slide synchronisation, submits fictional responses, verifies hidden/anonymous defaults, moderation, paused submissions and closure. An exportable report records pass/fail and room closure. No real students are involved. The rehearsal retains fictional responses in the closed test room; it does not delete data.
- This is an API rehearsal, not a physical 30-device or school network test. A teacher must be signed in to run it.

## v0.4.0 — live classroom pilot (connected)

The lesson editor now includes **Live classroom** and **Join room**. The dedicated Sydney Supabase pilot project is configured; only explicitly approved test facilitators can open rooms. No real student data should be collected yet. The pilot uses teacher email/password authentication, a facilitator allowlist, room codes, three-second polling, a read-only current-slide projection for students, and initially hidden responses with teacher moderation. Teachers may export all session responses. Rooms expire after six hours; 80 participants and 500 responses per room, with a maximum of three responses per participant per slide. Reloading a student tab requires rejoining (and can consume another participant slot); teacher sign-in is memory-only, and an existing room can be resumed with its code. Teacher timer and reveal controls remain on the teacher screen only.

Setup (dedicated test project; no real student data):
1. Run `supabase/live-v04.sql` in the Supabase SQL editor, not the historical schema.
2. Create a test facilitator in Authentication, disable public registration, and insert the user's UUID into the private facilitator allowlist as described in the SQL.
3. Populate `public/live-config.json` with the project's HTTPS URL and **public publishable/anon** key (never a service-role or secret key).
4. Deploy and test using two separate devices with synthetic responses, including anonymous/required-name modes, slide navigation, stale submission, room ownership, hidden responses, expiry and end-session behaviour.
5. Before real use, verify database permissions, rate limiting, retention/deletion policy, accessibility and the school network. No real student information should be collected in this pilot.

## v0.3.1 — Year 7 demonstration lesson

Choose **+ Year 7 demo** to add an independent, editable copy of **Year 7.1 — What causes Moon phases?** to My lessons. Existing lessons and responses are retained. Each click creates a separate copy; export the lesson to share it.

Suggested 40–50 minute sequence:

- 5 min: provocation and learning goals.
- 8 min: compare NASA Moon images, make an independent prediction and discuss.
- 12–15 min: investigate in Moon Phase Lab; identify full, new and quarter phases.
- 10 min: reveal the explanation in steps and apply it to sketches; contrast phases with eclipses.
- 5–10 min: retrieve without notes and complete the exit ticket.

Use Participant preview to rehearse responses on the teacher device. In a real class, collect student answers verbally or on paper until the live pilot is approved for real student use. Images and the simulation require internet access. NASA imagery is shown as supplied, so its orientation may differ from an Australian observer's view.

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
- No cloud lesson sync or native PowerPoint/Google Slides import yet. Export decks as backups and do not collect real student information in this prototype.

## Development

```sh
npm install
npm test
npm run build
npm run dev
```

React + TypeScript + Vite. The dedicated Supabase pilot uses authenticated facilitator access and restricted participant RPCs. Decks and sessions are distinct. Before real classroom use, complete the pilot and school approval checks above.

## Deployment

GitHub Pages uses the GitHub Actions source, Vite base `/Present3K/`, and the workflow builds and tests on each push to main.

https://scisims3000.github.io/Present3K/
