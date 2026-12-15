import React, { useEffect, useState } from 'react';
import { MOTION_DURATION } from '../../design/motion';

const VARIANTS = {
    primary: 'bg-[#FF5C00] text-white hover:bg-[#ea5400]',
    secondary: 'bg-white text-[#111111] hover:bg-[#F4EFE4]',
    muted: 'bg-[#F4EFE4] text-[#111111] hover:bg-[#e8e1d2]',
    success: 'bg-[#22C55E] text-[#111111] hover:bg-[#1eb153]',
    warning: 'bg-[#FACC15] text-[#111111] hover:bg-[#eab308]',
    danger: 'bg-[#EF4444] text-white hover:bg-[#dc2626]',
    dark: 'bg-[#111111] text-white hover:bg-[#262626]',
};

const SIZES = {
    sm: 'px-3 py-1.5 text-[12px] font-semibold',
    md: 'px-4 py-2 text-[13px] font-semibold',
    lg: 'px-6 py-3 text-[14px] font-bold',
};

export default function PressableButton({
    children,
    variant = 'primary',
    size = 'md',
    type = 'button',
    disabled = false,
    loading = false,
    saved = false,
    className = '',
    onClick,
    ...props
}) {
    const [showSaved, setShowSaved] = useState(false);

    useEffect(() => {
        if (!saved) return;
        setShowSaved(true);
        const timer = setTimeout(() => setShowSaved(false), MOTION_DURATION.savedFeedback);
        return () => clearTimeout(timer);
    }, [saved]);

    return (
        <button
            type={type}
            disabled={disabled || loading}
            onClick={onClick}
            className={`brutal-btn inline-flex items-center justify-center gap-2 tracking-[0.02em] select-none disabled:opacity-50 disabled:cursor-not-allowed ${VARIANTS[variant] || VARIANTS.primary} ${SIZES[size] || SIZES.md} ${className}`}
            {...props}
        >
            {loading ? (
                <span className="inline-flex items-center gap-2">
                    <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
                    <span>Working...</span>
                </span>
            ) : showSaved ? (
                <span>Saved ✓</span>
            ) : (
                children
            )}
        </button>
    );
}
