// Clean Web Audio API synthesizer for notifications, saves, messages & alerts (zero external audio dependencies)

const SOUND_PREF_KEY = 'elmghrabi_sound_enabled';
let sharedCtx = null;

export function isSoundEnabled() {
  try {
    const raw = localStorage.getItem(SOUND_PREF_KEY);
    return raw === null ? true : raw === '1';
  } catch {
    return true;
  }
}

export function setSoundEnabled(enabled) {
  try {
    localStorage.setItem(SOUND_PREF_KEY, enabled ? '1' : '0');
    window.dispatchEvent(new CustomEvent('elmghrabi-sound-toggle', { detail: Boolean(enabled) }));
  } catch {
    // ignore storage errors
  }
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctx();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {});
  }
  return sharedCtx;
}

function scheduleTone(ctx, freq, startOffset, duration, type = 'sine', peakGain = 0.08) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

// Unlock AudioContext softly on first user gesture so browser autoplay policies permit later background sounds
if (typeof window !== 'undefined') {
  const unlock = () => {
    try {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    } catch {
      // ignore
    }
    window.removeEventListener('pointerdown', unlock);
    window.removeEventListener('keydown', unlock);
  };
  window.addEventListener('pointerdown', unlock, { passive: true, once: true });
  window.addEventListener('keydown', unlock, { passive: true, once: true });
}

/** Pleasant ascending chime for Saving, Creating, Approving & Syncing */
export function playSaveSound() {
  if (!isSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    scheduleTone(ctx, 523.25, 0, 0.11, 'sine', 0.075); // C5
    scheduleTone(ctx, 659.25, 0.08, 0.12, 'sine', 0.08); // E5
    scheduleTone(ctx, 783.99, 0.16, 0.18, 'sine', 0.085); // G5
  } catch {
    // ignore Web Audio failure
  }
}

/** Distinct double-bell chime for Incoming Store Messages, Orders & Subscription Requests */
export function playNotifySound() {
  if (!isSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    scheduleTone(ctx, 880, 0, 0.15, 'triangle', 0.09); // A5
    scheduleTone(ctx, 1174.66, 0.12, 0.22, 'triangle', 0.095); // D6
    scheduleTone(ctx, 1318.51, 0.26, 0.26, 'sine', 0.07); // E6
  } catch {
    // ignore Web Audio failure
  }
}

/** Subtle alert tone for Errors, Rejections & Info notices */
export function playAlertSound(type = 'error') {
  if (!isSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (type === 'info') {
      scheduleTone(ctx, 659.25, 0, 0.14, 'sine', 0.065);
    } else {
      scheduleTone(ctx, 392.0, 0, 0.14, 'triangle', 0.08); // G4
      scheduleTone(ctx, 311.13, 0.12, 0.22, 'triangle', 0.08); // Eb4
    }
  } catch {
    // ignore Web Audio failure
  }
}
