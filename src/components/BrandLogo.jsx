import React from 'react';

export function BrandLogo({ size = 40, showText = true, light = false, titleText = 'ELMGHRABI', subtitleText = 'المغربي كلاود' }) {
  const isCustomTitle = titleText !== 'ELMGHRABI';
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <div
        style={{ width: size, height: size }}
        className="rounded-2xl gradient-brand flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0"
      >
        <svg
          width={size * 0.62}
          height={size * 0.62}
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M10 25.5H25.5C28.5376 25.5 31 23.0376 31 20C31 17.1636 28.8529 14.8286 26.0947 14.5326C25.1932 10.7852 21.8213 8 17.8 8C13.1056 8 9.3 11.8056 9.3 16.5C9.3 16.7165 9.3081 16.9311 9.324 17.1434C6.8606 17.756 5 19.9835 5 22.65C5 24.224 6.276 25.5 7.85 25.5H10Z"
            stroke="white"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14.5 19.5L17.2 22L22.5 16"
            stroke="white"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {showText && (
        <div className="leading-tight">
          <div
            className={`font-black tracking-tight ${isCustomTitle ? 'text-xs sm:text-sm' : 'text-lg'} ${
              light ? 'text-white' : 'text-slate-900'
            }`}
          >
            {titleText}
          </div>
          <div
            className={`text-[11px] font-bold ${
              light ? 'text-blue-100' : 'text-emerald-600'
            }`}
          >
            {subtitleText}
          </div>
        </div>
      )}
    </div>
  );
}
