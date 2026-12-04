import { createContext, type ReactNode } from 'react';

/** A message from the world: drawn as a note on the map, beside the place it is about. */
export interface Feedback {
  tone: 'info' | 'warn' | 'success';
  title: string;
  body?: ReactNode;
  /** Location id the note points at. Without it the note hangs at the top of the board. */
  at?: string;
}

export const BoardNoteContext = createContext<{ note: Feedback | null; dismiss: () => void }>({ note: null, dismiss: () => {} });
