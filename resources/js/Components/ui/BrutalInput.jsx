import React, { useState } from 'react';

export default function BrutalInput({
    label,
    error,
    id,
    as = 'input',
    className = '',
    containerClassName = '',
    ...props
}) {
    const [focused, setFocused] = useState(false);
    const inputId = id || props.name;
    const Component = as;

    return (
        <div className={`flex flex-col gap-1 ${containerClassName}`}>
            {label && (
                <label
                    htmlFor={inputId}
                    className={`text-[12px] font-semibold uppercase tracking-[0.04em] text-[#111111] transition-transform duration-120 ${
                        focused ? '-translate-y-0.5 text-[#FF5C00]' : ''
                    }`}
                >
                    {label}
                </label>
            )}
            <Component
                id={inputId}
                onFocus={(e) => {
                    setFocused(true);
                    props.onFocus?.(e);
                }}
                onBlur={(e) => {
                    setFocused(false);
                    props.onBlur?.(e);
                }}
                aria-invalid={error ? 'true' : 'false'}
                className={`brutal-input w-full px-3 py-2 text-[14px] text-[#111111] placeholder:text-[#5A5A5A] ${
                    error ? 'brutal-input-error' : ''
                } ${className}`}
                {...props}
            />
            {error && (
                <p role="alert" className="brutal-error-text text-[12px] font-semibold text-[#EF4444]">
                    {error}
                </p>
            )}
        </div>
    );
}
