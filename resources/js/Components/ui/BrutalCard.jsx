import React from 'react';

export default function BrutalCard({
    children,
    interactive = false,
    className = '',
    style = {},
    onClick,
    ...props
}) {
    return (
        <div
            onClick={onClick}
            style={style}
            className={`brutal-card ${interactive ? 'brutal-card-interactive cursor-pointer' : ''} ${className}`}
            {...props}
        >
            {children}
        </div>
    );
}
