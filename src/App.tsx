import { useEffect, useMemo, useState } from 'react';
import { ParticipantPanel } from './components/ParticipantPanel';
import { SlideRenderer } from './components/SlideRenderer';
import { sampleDeck, sampleNotes, sampleSession } from './lib/sampleData';
import { downloadJson, loadWorkspace, saveWorkspace } from './lib/storage';
import type { IdentityMode, ResponseNote } from './types';
import './styles.css';

export default function App() {
  const restored = loadWorkspace();
  const [deck] = useState(restored.deck || sampleDeck);
  const [session, setSession] = useState(restored.session || sampleSession);
  const [notes, setNotes] = useState<ResponseNote[]>(restored.notes || sampleNotes);
  const [mode, setMode] = useState<'console' | 'presenter'>('console');

  const slide = deck.slides[session.currentSlideIndex];
  const visibleNotes = useMemo(() => notes.filter(n => n.slideId === slide.id), [notes, slide.id]);

  useEffect(() => saveWorkspace(deck, session, notes), [deck, session, notes]);

  const move = (delta: number) => setSession(s => ({ ...s, currentSlideIndex: Math.max(0, Math.min(deck.slides.length - 1, s.currentSlideIndex + delta)) }));

  const addResponse = (content: string, displayName: string | null, identityMode: IdentityMode) => {
    setNotes(current => [...current, {
      id: crypto.randomUUID(), sessionId: session.id, slideId: slide.id, content,
      displayName, isAnonymous: identityMode === 'anonymous' || !displayName,
      pinned: false, hidden: false, createdAt: new Date().toISOString()
    }]);
  };

  if (mode === 'presenter') {
    return <main className="presenter-shell">
      <SlideRenderer slide={slide} notes={visibleNotes} presenter />
      <div className="presenter-controls">
        <button onClick={() => move(-1)} disabled={session.currentSlideIndex === 0}>‹</button>
        <span>{session.currentSlideIndex + 1} / {deck.slides.length}</span>
        <button onClick={() => move(1)} disabled={session.currentSlideIndex === deck.slides.length - 1}>›</button>
        <button onClick={() => setMode('console')}>◉ Console</button>
      </div>
    </main>;
  }

  return <main className="app-shell">
    <header className="topbar">
      <div><span className="brand-mark">P3K</span><div><h1>Present3000</h1><p>Interactive presentation and collaboration platform · v0.1.0</p></div></div>
      <div className="top-actions">
        <button onClick={() => saveWorkspace(deck, session, notes)}>💾 Save</button>
        <button onClick={() => downloadJson('present3000-session.json', { deck, session, notes })}>⬇ Export</button>
        <button className="primary" onClick={() => setMode('presenter')}>▶ Present</button>
      </div>
    </header>

    <section className="session-strip">
      <div><strong>{deck.title}</strong><span>Room {session.roomCode}</span></div>
      <div>👥 {session.participantCount} connected</div>
      <div>Facilitator key: <strong>{session.facilitatorKey}</strong></div>
    </section>

    <div className="workspace">
      <aside className="slide-list">
        <div className="panel-heading"><h2>Slides</h2><span>{deck.slides.length}</span></div>
        {deck.slides.map((item, index) => <button key={item.id} className={index === session.currentSlideIndex ? 'slide-thumb active' : 'slide-thumb'} onClick={() => setSession(s => ({ ...s, currentSlideIndex: index }))}>
          <span>{index + 1}</span><div><strong>{item.title}</strong><small>{item.type}</small></div>
        </button>)}
      </aside>

      <section className="stage-column">
        <div className="stage-toolbar">
          <button onClick={() => move(-1)} disabled={session.currentSlideIndex === 0}>‹ Previous</button>
          <span>Slide {session.currentSlideIndex + 1} of {deck.slides.length}</span>
          <button onClick={() => move(1)} disabled={session.currentSlideIndex === deck.slides.length - 1}>Next ›</button>
        </div>
        <SlideRenderer slide={slide} notes={visibleNotes} />
      </section>

      <aside className="right-panel">
        <div className="panel-heading"><h2>Live preview</h2><span>Participant</span></div>
        <ParticipantPanel slide={slide} onSubmit={addResponse} />
        <div className="speaker-notes"><span className="eyebrow">Speaker notes</span><p>Use this panel to rehearse the audience experience. In the production build, participants join with the room code on their own device.</p></div>
      </aside>
    </div>
  </main>;
}
