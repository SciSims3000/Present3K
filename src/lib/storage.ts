import type { Deck, ResponseNote, Session } from '../types';

const KEYS = { deck: 'present3000.deck', session: 'present3000.session', notes: 'present3000.notes' };

export function saveWorkspace(deck: Deck, session: Session, notes: ResponseNote[]) {
  localStorage.setItem(KEYS.deck, JSON.stringify(deck));
  localStorage.setItem(KEYS.session, JSON.stringify(session));
  localStorage.setItem(KEYS.notes, JSON.stringify(notes));
}

export function loadWorkspace(): { deck?: Deck; session?: Session; notes?: ResponseNote[] } {
  try {
    return {
      deck: JSON.parse(localStorage.getItem(KEYS.deck) || 'null') || undefined,
      session: JSON.parse(localStorage.getItem(KEYS.session) || 'null') || undefined,
      notes: JSON.parse(localStorage.getItem(KEYS.notes) || 'null') || undefined
    };
  } catch {
    return {};
  }
}

export function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}
