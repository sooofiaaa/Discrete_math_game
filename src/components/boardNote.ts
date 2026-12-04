import { createContext, type ReactNode } from 'react';

/** A message from the world: drawn as a note on the map, beside the place it is about. */
export interface Feedback {
  tone: 'info' | 'warn' | 'success';
  title?: string;
  body?: ReactNode;
  /** Location id the note points at. Without it the note hangs at the top of the board. */
  at?: string;
  /** Story notes read as narration: no title or close button, and they carry their own controls. */
  kind?: 'story';
  /** Stable identity, so a note only re-animates when its content changes. */
  key?: string;
}

export const BoardNoteContext = createContext<{ note: Feedback | null; dismiss: () => void }>({ note: null, dismiss: () => {} });

/** Places and roads, by location id. Roads are pairs of location ids. */
export interface Focus {
  vertices?: string[];
  edges?: [string, string][];
}

/**
 * What the shell draws on top of a level's board:
 *  - focus: places and roads the story or the explanation is talking about
 *  - guess: what the player predicted, kept in view while they experiment
 */
export const BoardOverlayContext = createContext<{ focus: Focus | null; guess: Focus | null }>({ focus: null, guess: null });

/** Road pairs from an edge-set signature such as "A-T|B-E". */
export function edgesFromSignature(sig: string | undefined): [string, string][] {
  if (!sig) return [];
  return sig
    .split('|')
    .filter(Boolean)
    .map((k) => k.split('-') as [string, string]);
}

/** Consecutive road pairs along a route of location ids. */
export function edgesAlong(route: string[]): [string, string][] {
  return route.slice(1).map((v, i) => [route[i], v]);
}
