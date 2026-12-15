import React, { useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';
import { MOTION_DURATION } from '../../design/motion';

const TYPE_STYLES = {
    success: { bg: 'bg-[#DCFCE7]', accent: '#22C55E', Icon: CheckCircle2 },
    error: { bg: 'bg-[#FEE2E2]', accent: '#EF4444', Icon: AlertTriangle },
    info: { bg: 'bg-[#FFE4D1]', accent: '#FF5C00', Icon: Info },
};

export function ToastItem({ toast, onDismiss }) {
    const config = TYPE_STYLES[toast.type] || TYPE_STYLES.info;
    const { Icon } = config;

    useEffect(() => {
        const timer = setTimeout(() => onDismiss(toast.id), MOTION_DURATION.toastAutoDismiss);
        return () => clearTimeout(timer);
    }, [toast.id, onDismiss]);

    return (
        <div
            role="status"
            className={`brutal-toast-enter relative overflow-hidden w-80 ${config.bg} border-2 border-[#111111] rounded-[10px] shadow-[4px_4px_0_#111111]`}
        >
            <div className="flex items-start gap-3 p-3.5">
                <Icon className="w-5 h-5 shrink-0 text-[#111111] mt-0.5" />
                <p className="text-[13px] font-semibold text-[#111111] flex-1 leading-snug">
                    {toast.message}
                </p>
                <button
                    type="button"
                    onClick={() => onDismiss(toast.id)}
                    aria-label="Dismiss notification"
                    className="p-0.5 text-[#111111] hover:opacity-70"
                >
                    <X className="w-4 h-4" />
                </button>
            </div>
            <div
                className="brutal-toast-progress h-[3px] w-full"
                style={{ backgroundColor: config.accent }}
            />
        </div>
    );
}

export default function BrutalToastContainer({ toasts, onDismiss }) {
    if (!toasts.length) return null;

    return (
        <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-3 pointer-events-auto">
            {toasts.map((toast) => (
                <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
            ))}
        </div>
    );
}
