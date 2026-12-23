import React from 'react';

export default function Input({
  icon: Icon,
  className = '',
  inputClassName = '',
  ...rest
}) {
  return (
    <div
      className={`glass-input relative flex items-center h-9 ${className}`}
    >
      {Icon && (
        <Icon
          size={14}
          aria-hidden="true"
          className="ml-3 shrink-0 text-[var(--text-muted)]"
        />
      )}
      <input
        className={`w-full h-full bg-transparent text-[13px] text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none ${Icon ? 'pl-2.5 pr-3' : 'px-3'} ${inputClassName}`}
        {...rest}
      />
    </div>
  );
}
