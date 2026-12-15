import React from 'react';
import PressableButton from './PressableButton';

export default function EmptyState({ title, description, actionLabel, onAction }) {
    return (
        <div className="brutal-empty-in flex flex-col items-center justify-center text-center p-12 bg-white border-2 border-[#111111] rounded-[14px] shadow-[4px_4px_0_#111111]">
            <svg
                width="88"
                height="88"
                viewBox="0 0 88 88"
                fill="none"
                className="mb-4"
                aria-hidden="true"
            >
                <rect x="10" y="16" width="68" height="56" rx="10" fill="#FFE4D1" stroke="#111111" strokeWidth="2.5" />
                <rect x="6" y="12" width="68" height="56" rx="10" fill="#FFFFFF" stroke="#111111" strokeWidth="2.5" />
                <rect x="16" y="24" width="22" height="10" rx="4" fill="#FF5C00" stroke="#111111" strokeWidth="2" />
                <rect x="16" y="40" width="46" height="8" rx="4" fill="#F4EFE4" stroke="#111111" strokeWidth="2" />
                <rect x="16" y="54" width="32" height="6" rx="3" fill="#22C55E" stroke="#111111" strokeWidth="2" />
            </svg>
            <h3 className="font-display text-[20px] font-bold text-[#111111]">{title}</h3>
            {description && (
                <p className="text-[14px] text-[#5A5A5A] max-w-md mt-2">{description}</p>
            )}
            {actionLabel && onAction && (
                <div className="mt-6 brutal-idle-float">
                    <PressableButton onClick={onAction}>{actionLabel}</PressableButton>
                </div>
            )}
        </div>
    );
}
