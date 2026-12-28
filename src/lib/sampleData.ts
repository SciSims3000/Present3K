import type { Deck, ResponseNote, Session } from '../types';

export const sampleDeck: Deck = {
  id: 'deck-demo',
  title: 'Faculty Ideas Meeting',
  description: 'A guided discussion using presentation and anonymous feedback slides.',
  version: '0.1.0',
  updatedAt: new Date().toISOString(),
  slides: [
    { id: 's1', type: 'title', title: 'Faculty Ideas Meeting', body: 'Five ideas. Five focused discussions. One shared record.' },
    { id: 's2', type: 'youtube', title: 'Context video', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', body: 'Replace this with any embeddable YouTube video.' },
    { id: 's3', type: 'webpage', title: 'Background webpage', url: 'https://example.com', body: 'Some websites block embedding; the open-page fallback remains available.' },
    { id: 's4', type: 'discussion', title: 'Idea 1', prompt: 'What is the strongest benefit of this proposal?', identityMode: 'anonymous', submissionsOpen: true },
    { id: 's5', type: 'discussion', title: 'Idea 2', prompt: 'What concern should we solve before proceeding?', identityMode: 'optional', submissionsOpen: true },
    { id: 's6', type: 'summary', title: 'Decisions and next steps', body: 'Pin the strongest responses and record agreed actions.' }
  ]
};

export const sampleSession: Session = {
  id: 'session-demo',
  deckId: 'deck-demo',
  roomCode: 'IDEA25',
  facilitatorKey: 'FAC-7K2P',
  currentSlideIndex: 0,
  status: 'live',
  participantCount: 12
};

export const sampleNotes: ResponseNote[] = [
  { id: 'r1', sessionId: 'session-demo', slideId: 's4', content: 'It gives staff a clear structure for contributing before discussion begins.', displayName: null, isAnonymous: true, pinned: true, hidden: false, createdAt: new Date().toISOString() },
  { id: 'r2', sessionId: 'session-demo', slideId: 's4', content: 'Quieter participants can contribute without needing to interrupt.', displayName: null, isAnonymous: true, pinned: false, hidden: false, createdAt: new Date().toISOString() },
  { id: 'r3', sessionId: 'session-demo', slideId: 's4', content: 'The responses become a useful meeting record.', displayName: null, isAnonymous: true, pinned: false, hidden: false, createdAt: new Date().toISOString() }
];
