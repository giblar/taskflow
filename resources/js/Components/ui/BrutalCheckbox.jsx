import React from 'react';

export default function BrutalCheckbox({ checked, onChange, label, disabled = false, className = '' }) {
    return (
        <label
            className={`inline-flex items-center gap-2.5 select-none ${
                disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
            } ${className}`}
        >
            <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                disabled={disabled}
                onClick={() => !disabled && onChange?.(!checked)}
                className={`w-5 h-5 rounded-[6px] border-2 border-[#111111] flex items-center justify-center transition-colors duration-120 ${
                    checked ? 'bg-[#22C55E] brutal-check-pop' : 'bg-white hover:bg-[#F4EFE4]'
                }`}
            >
                <svg
                    viewBox="0 0 16 16"
                    className="w-3.5 h-3.5 text-[#111111]"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                >
                    <path
                        d="M3.5 8.5L6.5 11.5L12.5 4.5"
                        style={{
                            strokeDasharray: 20,
                            strokeDashoffset: checked ? 0 : 20,
                            transition: 'stroke-dashoffset 160ms cubic-bezier(0.2, 0, 0, 1)',
                        }}
                    />
                </svg>
            </button>
            {label && (
                <span
                    className={`text-[14px] ${
                        checked ? 'line-through text-[#5A5A5A]' : 'text-[#111111] font-medium'
                    }`}
                >
                    {label}
                </span>
            )}
        </label>
    );
}
