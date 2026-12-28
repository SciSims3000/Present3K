export type IdentityMode = 'anonymous' | 'optional' | 'named';
export type SlideType = 'title' | 'content' | 'youtube' | 'webpage' | 'discussion' | 'poll' | 'summary' | 'image' | 'reveal' | 'timer';
export type SlideLayout = 'standard' | 'centred' | 'split';
export type SlideTheme = 'light' | 'dark' | 'science';

export interface Slide {
  id: string;
  type: SlideType;
  title: string;
  body?: string;
  url?: string;
  prompt?: string;
  identityMode?: IdentityMode;
  submissionsOpen?: boolean;
  imageUrl?: string;
  imageAlt?: string;
  revealSteps?: string;
  durationSeconds?: number;
  layout?: SlideLayout;
  theme?: SlideTheme;
}

export interface Deck {
  id: string;
  title: string;
  description: string;
  version: string;
  slides: Slide[];
  updatedAt: string;
}

export interface Session {
  id: string;
  deckId: string;
  roomCode: string;
  facilitatorKey: string;
  currentSlideIndex: number;
  status: 'draft' | 'live' | 'ended';
  participantCount: number;
}

export interface ResponseNote {
  id: string;
  sessionId: string;
  slideId: string;
  content: string;
  displayName: string | null;
  isAnonymous: boolean;
  pinned: boolean;
  hidden: boolean;
  createdAt: string;
}
