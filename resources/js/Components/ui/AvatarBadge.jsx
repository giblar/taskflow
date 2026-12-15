import React from 'react';
import { getInitials } from '../../Utils/formatters';

export default function AvatarBadge({ name, color = '#FF5C00', size = 'md', className = '' }) {
    const sizeClasses = {
        xs: 'w-6 h-6 text-[10px]',
        sm: 'w-7 h-7 text-[11px]',
        md: 'w-8 h-8 text-[12px]',
        lg: 'w-11 h-11 text-[14px]',
    };

    return (
        <span
            title={name}
            style={{ backgroundColor: color }}
            className={`inline-flex items-center justify-center rounded-full border-2 border-[#111111] font-display font-bold text-white shrink-0 select-none ${
                sizeClasses[size] || sizeClasses.md
            } ${className}`}
        >
            {getInitials(name)}
        </span>
    );
}
