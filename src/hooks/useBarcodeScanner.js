import { useEffect, useRef } from 'react';

// Crisp Web Audio API supermarket scanner beep (no external audio files required)
export function playScannerBeep(success = true) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = success ? 'sine' : 'sawtooth';
    osc.frequency.setValueAtTime(success ? 1350 : 300, ctx.currentTime);
    gain.gain.setValueAtTime(0.12, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + (success ? 0.09 : 0.22));
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + (success ? 0.095 : 0.23));
  } catch {
    // ignore if browser blocks audio before gesture
  }
}

/**
 * Global USB / Bluetooth / 2.4GHz HID Barcode Scanner Hook.
 * Automatically captures rapid scanner keystrokes + Enter EVEN when the search input is NOT focused,
 * without interfering with normal human typing in form inputs.
 */
export function useBarcodeScanner({ enabled = true, onScan, minLength = 3, maxGapMs = 85 }) {
  const bufferRef = useRef('');
  const lastTimeRef = useRef(0);
  const onScanRef = useRef(onScan);

  useEffect(() => {
    onScanRef.current = onScan;
  }, [onScan]);

  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (e) => {
      // Ignore modifier shortcuts (Ctrl/Alt/Meta)
      if (e.ctrlKey || e.altKey || e.metaKey) return;

      const activeTag = document.activeElement?.tagName?.toLowerCase();
      const isTextField =
        activeTag === 'input' || activeTag === 'textarea' || activeTag === 'select';
      const isBarcodeInput = Boolean(document.activeElement?.dataset?.barcodeInput === 'true');

      const now = Date.now();
      const gap = now - lastTimeRef.current;

      // Reset buffer if gap is too slow (human typing)
      if (gap > maxGapMs && bufferRef.current.length > 0) {
        bufferRef.current = '';
      }

      if (e.key === 'Enter') {
        const code = bufferRef.current.trim();
        if (code.length >= minLength && (!isTextField || isBarcodeInput)) {
          e.preventDefault();
          bufferRef.current = '';
          onScanRef.current?.(code);
          return;
        }
        bufferRef.current = '';
        return;
      }

      // Accept printable single characters (digits, letters, -, _, ., /)
      if (e.key.length === 1 && /^[0-9a-zA-Z\-_./]$/.test(e.key)) {
        // If user is typing inside a normal non-barcode input, only capture if speed is clearly a hardware scanner
        if (isTextField && !isBarcodeInput) {
          if (bufferRef.current.length === 0) {
            bufferRef.current = e.key;
            lastTimeRef.current = now;
            return;
          }
          if (gap <= 45) {
            bufferRef.current += e.key;
            lastTimeRef.current = now;
          } else {
            bufferRef.current = '';
          }
          return;
        }

        bufferRef.current += e.key;
        lastTimeRef.current = now;
      }
    };

    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [enabled, minLength, maxGapMs]);
}

/**
 * Find product by exact SKU, barcode, or EAN-13 scale barcode prefix.
 */
export function matchProductByBarcode(products, rawCode) {
  const code = String(rawCode || '').trim().toLowerCase();
  if (!code) return null;

  // 1. Exact match on barcode or sku
  const exact = products.find(
    (p) =>
      String(p.barcode || '').trim().toLowerCase() === code ||
      String(p.sku || '').trim().toLowerCase() === code
  );
  if (exact) return exact;

  // 2. Supermarket weight/price scale barcode (13 digits starting with 20-29, item code in digits 2..7)
  if (/^2[0-9]\d{11}$/.test(code)) {
    const itemPrefix = code.slice(2, 7);
    const scaleMatch = products.find(
      (p) =>
        String(p.sku || '').trim().toLowerCase() === itemPrefix ||
        String(p.barcode || '').trim().toLowerCase() === itemPrefix
    );
    if (scaleMatch) return scaleMatch;
  }

  return null;
}
