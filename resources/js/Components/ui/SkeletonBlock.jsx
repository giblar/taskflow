import React from 'react';

export default function SkeletonBlock({ className = 'h-6 w-full' }) {
    return <div aria-hidden="true" className={`brutal-skeleton ${className}`} />;
}
