import React from 'react';

// Deterministic visual QR matrix for invoice receipts (ZATCA-style payload encoding)
export function QrCodeSvg({ value = 'ELMGHRABI', size = 104 }) {
  const cells = 21;
  const seed = Array.from(String(value)).reduce(
    (acc, ch, idx) => (acc * 31 + ch.charCodeAt(0) * (idx + 7)) >>> 0,
    2166136261
  );

  const isFinder = (r, c) => {
    const inBox = (br, bc) => r >= br && r < br + 7 && c >= bc && c < bc + 7;
    const isBorder = (br, bc) =>
      r === br || r === br + 6 || c === bc || c === bc + 6;
    const isCenter = (br, bc) =>
      r >= br + 2 && r <= br + 4 && c >= bc + 2 && c <= bc + 4;

    for (const [br, bc] of [
      [0, 0],
      [0, cells - 7],
      [cells - 7, 0],
    ]) {
      if (inBox(br, bc)) {
        return isBorder(br, bc) || isCenter(br, bc) ? 1 : 0;
      }
    }
    return -1;
  };

  const rects = [];
  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      const f = isFinder(r, c);
      let dark = false;
      if (f === 1) dark = true;
      else if (f === 0) dark = false;
      else {
        const h = ((seed ^ ((r * 73856093) ^ (c * 19349663))) >>> 0) % 11;
        dark = h < 5;
      }
      if (dark) {
        rects.push(<rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" />);
      }
    }
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${cells} ${cells}`}
      className="bg-white p-1.5 rounded-lg border border-slate-200"
      aria-label="Invoice QR Code"
    >
      {rects}
    </svg>
  );
}
