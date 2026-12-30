import { useSyncExternalStore } from 'react';
const sub = (f: () => void) => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };
export const useRoute = () => useSyncExternalStore(sub, () => location.hash.slice(1) || '/');
export const go = (to: string, replace = false) => { if (replace) location.replace('#' + to); else location.hash = to; window.scrollTo(0, 0); };
export const back = () => history.length > 1 ? history.back() : go('/');
