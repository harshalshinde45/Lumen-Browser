import React, { useId } from 'react';

/**
 * Custom geometric Lumen Aurora emblem — clean prismatic star inside luminous ring.
 */
export default function LumenLogo({ size = 18, className = '' }) {
  const gradId = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id={gradId} x1="3" y1="3" x2="21" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#9B72FF" />
          <stop offset="52%" stopColor="#648CFF" />
          <stop offset="100%" stopColor="#53DCC8" />
        </linearGradient>
      </defs>
      <circle
        cx="12"
        cy="12"
        r="9.25"
        stroke={`url(#${gradId})`}
        strokeWidth="1.75"
        strokeOpacity="0.95"
      />
      <path
        d="M12 5.4L14.15 9.85L18.6 12L14.15 14.15L12 18.6L9.85 14.15L5.4 12L9.85 9.85L12 5.4Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}
