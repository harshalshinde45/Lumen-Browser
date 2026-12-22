import React, { useEffect, useState } from 'react';
import { Globe, Loader2, Moon } from 'lucide-react';
import { isInternalUrl } from '@shared/url';

export default function TabFavicon({
  src,
  url,
  isLoading = false,
  isSuspended = false,
  isActive = false,
  size = 14,
}) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (isLoading) {
    return (
      <Loader2
        size={size}
        aria-hidden="true"
        className="animate-spin shrink-0 text-[var(--accent)]"
      />
    );
  }

  if (isSuspended) {
    return (
      <Moon
        size={size}
        aria-hidden="true"
        className="shrink-0 text-[var(--text-muted)]"
      />
    );
  }

  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="object-contain shrink-0 rounded-[3px]"
        onError={() => setFailed(true)}
      />
    );
  }

  if (isInternalUrl(url)) {
    return (
      <span
        aria-hidden="true"
        className="shrink-0 rounded-full inline-block"
        style={{
          width: Math.max(7, Math.round(size * 0.55)),
          height: Math.max(7, Math.round(size * 0.55)),
          backgroundColor: isActive ? 'var(--accent)' : 'var(--text-muted)',
        }}
      />
    );
  }

  return (
    <Globe
      size={size}
      aria-hidden="true"
      className={`shrink-0 ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}
    />
  );
}
