import React from 'react';

/**
 * Custom geometric Lumen Iris emblem — replaces generic icon placeholders.
 */
export default function LumenLogo({ size = 18, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="12"
        cy="12"
        r="9.25"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeOpacity="0.9"
      />
      <path
        d="M12 5.5L14.2 9.8L18.5 12L14.2 14.2L12 18.5L9.8 14.2L5.5 12L9.8 9.8L12 5.5Z"
        fill="currentColor"
      />
    </svg>
  );
}
