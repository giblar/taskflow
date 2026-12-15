/**
 * TASKFLOW Centralized Motion Tokens (AGENTS.md §2.4)
 * Never hardcode ad-hoc animation durations or easings in components.
 */

export const MOTION_DURATION = {
    instant: 80,
    fast: 120,
    base: 200,
    slow: 320,
    toastAutoDismiss: 4000,
    savedFeedback: 1200,
    commandStaggerStep: 20,
    commandStaggerMaxItems: 5,
};

export const MOTION_EASING = {
    out: 'cubic-bezier(0.2, 0, 0, 1)',
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    snap: 'cubic-bezier(0.4, 0, 1, 1)',
};

export const DESIGN_TOKENS = {
    colors: {
        bgBase: '#FEF9EF',
        bgPanel: '#FFFFFF',
        bgMuted: '#F4EFE4',
        ink: '#111111',
        inkMuted: '#5A5A5A',
        accent: '#FF5C00',
        accentSoft: '#FFE4D1',
        success: '#22C55E',
        successSoft: '#DCFCE7',
        warning: '#FACC15',
        danger: '#EF4444',
        info: '#3B82F6',
        purple: '#A855F7',
    },
    priorityColors: {
        low: '#5A5A5A',
        medium: '#3B82F6',
        high: '#FF5C00',
        urgent: '#EF4444',
    },
    statusMeta: {
        backlog: { label: 'BACKLOG', bg: '#F4EFE4', text: '#111111' },
        todo: { label: 'TO DO', bg: '#FFFFFF', text: '#111111' },
        in_progress: { label: 'IN PROGRESS', bg: '#3B82F6', text: '#FFFFFF' },
        in_review: { label: 'IN REVIEW', bg: '#FACC15', text: '#111111' },
        done: { label: 'DONE', bg: '#22C55E', text: '#111111' },
    },
};

export function getStaggerDelay(index) {
    const clamped = Math.min(index, MOTION_DURATION.commandStaggerMaxItems - 1);
    return `${clamped * MOTION_DURATION.commandStaggerStep}ms`;
}

export function prefersReducedMotion() {
    if (typeof window === 'undefined' || !window.matchMedia) {
        return false;
    }
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}
