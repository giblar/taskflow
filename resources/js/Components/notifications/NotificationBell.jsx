import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck } from 'lucide-react';
import { router } from '@inertiajs/react';
import { formatRelativeTime } from '../../Utils/formatters';

export default function NotificationBell({ notifications = { unread_count: 0, items: [] } }) {
    const [open, setOpen] = useState(false);
    const [wiggling, setWiggling] = useState(false);
    const prevCountRef = useRef(notifications.unread_count);
    const panelRef = useRef(null);

    useEffect(() => {
        if (notifications.unread_count > prevCountRef.current) {
            setWiggling(true);
            const t = setTimeout(() => setWiggling(false), 320);
            prevCountRef.current = notifications.unread_count;
            return () => clearTimeout(t);
        }
        prevCountRef.current = notifications.unread_count;
    }, [notifications.unread_count]);

    useEffect(() => {
        const handleClickOutside = (e) => {
            if (panelRef.current && !panelRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        if (open) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [open]);

    const handleMarkRead = (item) => {
        router.post(`/notifications/${item.id}/read`, {}, {
            preserveScroll: true,
            onSuccess: () => {
                if (item.data?.action_url) {
                    setOpen(false);
                    router.visit(item.data.action_url);
                }
            },
        });
    };

    const handleMarkAllRead = () => {
        router.post('/notifications/read-all', {}, { preserveScroll: true });
    };

    return (
        <div className="relative" ref={panelRef}>
            <button
                type="button"
                onClick={() => setOpen((v) => !v)}
                aria-label="Notifications"
                className="brutal-btn relative bg-white p-2 text-[#111111]"
            >
                <Bell className={`w-4 h-4 ${wiggling ? 'brutal-bell-wiggle' : ''}`} />
                {notifications.unread_count > 0 && (
                    <span
                        key={notifications.unread_count}
                        className="brutal-badge-pop absolute -top-2 -right-2 min-w-[20px] h-5 px-1 rounded-full bg-[#FF5C00] text-white border-2 border-[#111111] text-[10px] font-bold flex items-center justify-center"
                    >
                        {notifications.unread_count > 9 ? '9+' : notifications.unread_count}
                    </span>
                )}
            </button>

            {open && (
                <div className="brutal-cmd-panel absolute right-0 mt-2 w-88 bg-white border-2 border-[#111111] rounded-[12px] shadow-[6px_6px_0_#111111] z-40 overflow-hidden">
                    <div className="flex items-center justify-between px-4 py-3 bg-[#FEF9EF] border-b-2 border-[#111111]">
                        <span className="font-display font-bold text-[14px] uppercase tracking-[0.04em]">
                            Notifications
                        </span>
                        {notifications.unread_count > 0 && (
                            <button
                                type="button"
                                onClick={handleMarkAllRead}
                                className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#FF5C00] hover:underline"
                            >
                                <CheckCheck className="w-3.5 h-3.5" />
                                Mark all read
                            </button>
                        )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y-2 divide-[#F4EFE4]">
                        {notifications.items.length === 0 ? (
                            <div className="p-6 text-center text-[13px] text-[#5A5A5A]">
                                All caught up! No notifications yet.
                            </div>
                        ) : (
                            notifications.items.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => handleMarkRead(item)}
                                    className={`w-full text-left px-4 py-3 hover:bg-[#FEF9EF] transition-colors duration-120 flex items-start gap-2.5 ${
                                        !item.read_at ? 'bg-[#FFE4D1]/40' : 'bg-white'
                                    }`}
                                >
                                    <span
                                        className={`mt-1.5 w-2 h-2 rounded-full shrink-0 border border-[#111111] ${
                                            !item.read_at ? 'bg-[#FF5C00]' : 'bg-[#F4EFE4]'
                                        }`}
                                    />
                                    <div className="min-w-0 flex-1">
                                        <p className="text-[13px] font-bold text-[#111111] truncate">
                                            {item.data?.title || 'Notification'}
                                        </p>
                                        <p className="text-[12px] text-[#5A5A5A] mt-0.5 leading-snug">
                                            {item.data?.message}
                                        </p>
                                        <span className="text-[11px] font-mono text-[#5A5A5A] mt-1 block">
                                            {formatRelativeTime(item.created_at)}
                                        </span>
                                    </div>
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
