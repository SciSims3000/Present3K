import { useState } from 'react';
import type { IdentityMode, Slide } from '../types';

interface Props { slide: Slide; onSubmit: (content: string, name: string | null, mode: IdentityMode) => void; }

export function ParticipantPanel({ slide, onSubmit }: Props) {
  const [content, setContent] = useState('');
  const [name, setName] = useState('');
  const mode = slide.identityMode || 'anonymous';

  if (slide.type !== 'discussion') return <div className="participant-card"><h2>Follow the presentation</h2><p>The facilitator is currently presenting <strong>{slide.title}</strong>.</p></div>;

  const submit = () => {
    if (slide.submissionsOpen === false || !content.trim()) return;
    if (mode === 'named' && !name.trim()) return;
    onSubmit(content.trim(), mode === 'anonymous' ? null : name.trim() || null, mode);
    setContent('');
  };

  return <div className="participant-card">
    <span className="eyebrow">Participant view</span>
    <h2>{slide.title}</h2>
    <p>{slide.prompt}</p>
    {mode !== 'anonymous' && <input value={name} onChange={e => setName(e.target.value)} placeholder={mode === 'named' ? 'Your name (required)' : 'Your name (optional)'} />}
    <textarea aria-label="Your response" disabled={slide.submissionsOpen === false} value={content} onChange={e => setContent(e.target.value)} placeholder="Write your response…" maxLength={280} />
    <div className="participant-meta"><span>{content.length}/280</span><strong>{mode === 'anonymous' ? 'Your identity will not be collected.' : mode === 'optional' ? 'You may remain anonymous.' : 'Your name will be shown.'}</strong></div>
    <button disabled={slide.submissionsOpen === false || !content.trim() || (mode === "named" && !name.trim())} onClick={submit}>{slide.submissionsOpen === false ? "Submissions paused" : "Submit response"}</button>
  </div>;
}
