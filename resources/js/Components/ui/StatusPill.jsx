import React from 'react';
import { DESIGN_TOKENS } from '../../design/motion';

export default function StatusPill({ status = 'todo', className = '' }) {
    const meta = DESIGN_TOKENS.statusMeta[status] || {
        label: String(status).replace('_', ' ').toUpperCase(),
        bg: '#F4EFE4',
        text: '#111111',
    };

    return (
        <span
            style={{ backgroundColor: meta.bg, color: meta.text }}
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full border-2 border-[#111111] text-[11px] font-bold uppercase tracking-[0.05em] leading-tight ${className}`}
        >
            {meta.label}
        </span>
    );
}
