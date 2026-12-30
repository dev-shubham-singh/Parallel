import { unlockAudio, type SessionConfig } from '../audio/useSession';
import { save } from '../data/store';
import { go } from '../hooks/router';
/** Must be called from a tap: iOS only allows audio that a gesture has unlocked. */
export function quickStart(cfg: SessionConfig) { unlockAudio(); save('is.session', cfg); save('is.last', { ...cfg, resume: 0 }); save('is.progress', null); go('/player'); }
