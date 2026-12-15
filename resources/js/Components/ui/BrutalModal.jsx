import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export default function BrutalModal({
    open,
    onClose,
    title,
    subtitle,
    maxWidth = 'max-w-2xl',
    children,
}) {
    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e) => {
            if (e.key === 'Escape') {
                e.stopPropagation();
                onClose?.();
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, onClose]);

    if (!open) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label={title || 'Modal'}
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
        >
            <div
                className="brutal-backdrop fixed inset-0 bg-[#111111]/45"
                onClick={onClose}
            />
            <div
                className={`brutal-modal-panel relative z-10 w-full ${maxWidth} max-h-[90vh] flex flex-col bg-white border-2 border-[#111111] rounded-[14px] shadow-[6px_6px_0_#111111] overflow-hidden`}
            >
                {(title || onClose) && (
                    <div className="flex items-start justify-between gap-4 px-6 py-4 bg-[#FEF9EF] border-b-2 border-[#111111]">
                        <div>
                            {title && (
                                <h2 className="font-display text-[20px] font-bold tracking-[-0.01em] text-[#111111]">
                                    {title}
                                </h2>
                            )}
                            {subtitle && (
                                <p className="text-[13px] text-[#5A5A5A] mt-0.5">{subtitle}</p>
                            )}
                        </div>
                        {onClose && (
                            <button
                                type="button"
                                onClick={onClose}
                                aria-label="Close modal"
                                className="brutal-btn bg-white p-1.5 text-[#111111] hover:bg-[#FFE4D1]"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                )}
                <div className="overflow-y-auto p-6">{children}</div>
            </div>
        </div>
    );
}
