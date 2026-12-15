import React, { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import {
    Search,
    LayoutDashboard,
    Kanban,
    Calendar,
    BarChart3,
    Zap,
    Settings,
    ArrowRight,
    FileText,
} from 'lucide-react';
import { getStaggerDelay } from '../../design/motion';

export default function CommandPalette({ open, onClose, workspaceId, onNavigate }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState({ boards: [], cards: [] });
    const [loading, setLoading] = useState(false);
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef(null);

    const staticActions = useMemo(() => {
        if (!workspaceId) return [];
        return [
            { id: 'nav-dashboard', type: 'action', title: 'Go to Dashboard', subtitle: 'Workspace overview', url: `/workspaces/${workspaceId}/dashboard`, Icon: LayoutDashboard },
            { id: 'nav-boards', type: 'action', title: 'Go to Boards', subtitle: 'All Kanban boards', url: `/workspaces/${workspaceId}/boards`, Icon: Kanban },
            { id: 'nav-calendar', type: 'action', title: 'Go to Calendar', subtitle: 'Monthly & weekly deadlines', url: `/workspaces/${workspaceId}/calendar`, Icon: Calendar },
            { id: 'nav-analytics', type: 'action', title: 'Go to Analytics', subtitle: 'Metrics & team workload', url: `/workspaces/${workspaceId}/analytics`, Icon: BarChart3 },
            { id: 'nav-automations', type: 'action', title: 'Go to Automations', subtitle: 'Workflow rules', url: `/workspaces/${workspaceId}/automations`, Icon: Zap },
            { id: 'nav-settings', type: 'action', title: 'Workspace Settings', subtitle: 'Members & roles', url: `/workspaces/${workspaceId}/settings`, Icon: Settings },
        ];
    }, [workspaceId]);

    useEffect(() => {
        if (!open) {
            setQuery('');
            setSelectedIndex(0);
            return;
        }
        const timer = setTimeout(() => inputRef.current?.focus(), 30);
        return () => clearTimeout(timer);
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const controller = new AbortController();
        setLoading(true);
        const timer = setTimeout(async () => {
            try {
                const res = await fetch(`/search/quick?q=${encodeURIComponent(query)}`, {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });
                if (res.ok) {
                    const data = await res.json();
                    setResults({ boards: data.boards || [], cards: data.cards || [] });
                }
            } catch {
                // Ignore abort / network errors during typing
            } finally {
                setLoading(false);
            }
        }, 120);

        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [open, query]);

    const items = useMemo(() => {
        const q = query.trim().toLowerCase();
        const filteredActions = staticActions.filter(
            (a) => !q || a.title.toLowerCase().includes(q) || a.subtitle.toLowerCase().includes(q)
        );
        return [
            ...results.cards.map((c) => ({ ...c, key: `card-${c.id}`, Icon: FileText })),
            ...results.boards.map((b) => ({ ...b, key: `board-${b.id}`, Icon: Kanban })),
            ...filteredActions.map((a) => ({ ...a, key: a.id })),
        ];
    }, [query, results, staticActions]);

    useEffect(() => {
        setSelectedIndex(0);
    }, [items.length, query]);

    const selectItem = (item) => {
        if (!item?.url) return;
        onClose?.();
        if (onNavigate) {
            onNavigate(item.url);
        } else {
            router.visit(item.url);
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === 'Escape') {
            e.preventDefault();
            onClose?.();
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex((i) => (items.length ? (i + 1) % items.length : 0));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex((i) => (items.length ? (i - 1 + items.length) % items.length : 0));
        } else if (e.key === 'Enter' && items[selectedIndex]) {
            e.preventDefault();
            selectItem(items[selectedIndex]);
        }
    };

    if (!open) return null;

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Command Palette"
            className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
        >
            <div className="brutal-backdrop fixed inset-0 bg-[#111111]/45" onClick={onClose} />
            <div
                onKeyDown={handleKeyDown}
                className="brutal-cmd-panel relative z-10 w-full max-w-xl bg-white border-2 border-[#111111] rounded-[14px] shadow-[6px_6px_0_#111111] overflow-hidden"
            >
                <div className="flex items-center gap-3 px-4 py-3.5 bg-[#FEF9EF] border-b-2 border-[#111111]">
                    <Search className="w-5 h-5 text-[#111111] shrink-0" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Search tasks, boards, or jump to a view..."
                        className="w-full bg-transparent text-[15px] font-medium text-[#111111] placeholder:text-[#5A5A5A] focus:outline-none"
                    />
                    <kbd className="px-2 py-0.5 text-[11px] font-mono font-semibold bg-white border-2 border-[#111111] rounded-[6px]">
                        ESC
                    </kbd>
                </div>

                <div className="max-h-80 overflow-y-auto p-2">
                    {loading && items.length === 0 ? (
                        <div className="p-4 text-center text-[13px] text-[#5A5A5A]">Searching...</div>
                    ) : items.length === 0 ? (
                        <div className="p-6 text-center text-[13px] text-[#5A5A5A]">
                            No matches found for &ldquo;{query}&rdquo;.
                        </div>
                    ) : (
                        items.map((item, idx) => {
                            const Icon = item.Icon || ArrowRight;
                            const active = idx === selectedIndex;
                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    onMouseEnter={() => setSelectedIndex(idx)}
                                    onClick={() => selectItem(item)}
                                    style={{ animationDelay: getStaggerDelay(idx) }}
                                    className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-[8px] text-left border-2 transition-colors duration-120 ${
                                        active
                                            ? 'bg-[#FFE4D1] border-[#111111] shadow-[2px_2px_0_#111111]'
                                            : 'border-transparent hover:bg-[#F4EFE4]'
                                    }`}
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <span className="w-8 h-8 rounded-[6px] bg-white border-2 border-[#111111] flex items-center justify-center shrink-0">
                                            <Icon className="w-4 h-4 text-[#111111]" />
                                        </span>
                                        <div className="min-w-0">
                                            <p className="text-[14px] font-bold text-[#111111] truncate">
                                                {item.title}
                                            </p>
                                            {item.subtitle && (
                                                <p className="text-[12px] text-[#5A5A5A] truncate">
                                                    {item.subtitle}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                    <span className="text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-full bg-white border border-[#111111] text-[#111111] shrink-0">
                                        {item.type}
                                    </span>
                                </button>
                            );
                        })
                    )}
                </div>

                <div className="flex items-center justify-between px-4 py-2 bg-[#F4EFE4] border-t-2 border-[#111111] text-[11px] font-mono text-[#5A5A5A]">
                    <span>↑↓ navigate · ↵ open</span>
                    <span>Press ? for all shortcuts</span>
                </div>
            </div>
        </div>
    );
}
