import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { loadState, reduce, saveState, type Action, type GameState, type Notice } from './state';

interface Store {
  state: GameState;
  dispatch: (a: Action) => void;
  notices: Notice[];
  dismiss: (id: number) => void;
}

const Ctx = createContext<Store | null>(null);

export function GameProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<GameState>(() => loadState());
  const [notices, setNotices] = useState<Notice[]>([]);
  const stateRef = useRef(state);
  const nextId = useRef(1);

  const dispatch = useCallback((a: Action) => {
    const out = reduce(stateRef.current, a);
    stateRef.current = out.state;
    setState(out.state);
    if (out.notices.length) {
      const withIds = out.notices.map((n) => ({ ...n, id: nextId.current++ }));
      setNotices((cur) => [...cur, ...withIds]);
    }
  }, []);

  const dismiss = useCallback((id: number) => setNotices((cur) => cur.filter((n) => n.id !== id)), []);

  useEffect(() => saveState(state), [state]);

  const value = useMemo(() => ({ state, dispatch, notices, dismiss }), [state, dispatch, notices, dismiss]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useGame(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useGame outside GameProvider');
  return s;
}
