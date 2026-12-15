import React from 'react';
import { DESIGN_TOKENS } from '../../design/motion';

export function getPriorityColor(priority = 'medium') {
    return DESIGN_TOKENS.priorityColors[priority] || DESIGN_TOKENS.priorityColors.medium;
}

export default function PriorityStripe({ priority = 'medium', showLabel = false, className = '' }) {
    const color = getPriorityColor(priority);

    if (showLabel) {
        return (
            <span
                className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[6px] border-2 border-[#111111] bg-white text-[11px] font-bold uppercase tracking-[0.04em] ${className}`}
            >
                <span className="w-2 h-2 rounded-full border border-[#111111]" style={{ backgroundColor: color }} />
                {priority}
            </span>
        );
    }

    return (
        <span
            aria-hidden="true"
            style={{ backgroundColor: color }}
            className={`block w-1.5 shrink-0 self-stretch rounded-l-[8px] ${className}`}
        />
    );
}
