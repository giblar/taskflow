import React, { useCallback, useEffect, useState } from 'react';
import { Link, router, usePage } from '@inertiajs/react';
import {
    Layers,
    LayoutDashboard,
    Kanban,
    Calendar,
    BarChart3,
    Zap,
    Search,
    Settings,
    LogOut,
    Plus,
    ChevronDown,
    HelpCircle,
    Menu,
    X,
} from 'lucide-react';
import AvatarBadge from '../Components/ui/AvatarBadge';
import NotificationBell from '../Components/notifications/NotificationBell';
import CommandPalette from '../Components/command/CommandPalette';
import ShortcutsModal from '../Components/command/ShortcutsModal';
import BrutalToastContainer from '../Components/ui/BrutalToast';

export default function AppLayout({ workspace = null, title = '', headerActions = null, children }) {
    const { auth, workspaces = [], notifications, flash } = usePage().props;
    const currentUrl = usePage().url;

    const [cmdOpen, setCmdOpen] = useState(false);
    const [shortcutsOpen, setShortcutsOpen] = useState(false);
    const [wsMenuOpen, setWsMenuOpen] = useState(false);
    const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
    const [toasts, setToasts] = useState([]);

    const activeWorkspace = workspace || workspaces[0] || null;

    const addToast = useCallback((message, type = 'info') => {
        if (!message) return;
        const id = `${Date.now()}-${Math.random()}`;
        setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
    }, []);

    const dismissToast = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    useEffect(() => {
        if (flash?.success) addToast(flash.success, 'success');
        if (flash?.error) addToast(flash.error, 'error');
        if (flash?.info) addToast(flash.info, 'info');
    }, [flash?.success, flash?.error, flash?.info, addToast]);

    // Global keyboard shortcuts: ⌘K / Ctrl+K and ?
    useEffect(() => {
        const onKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setCmdOpen((v) => !v);
                return;
            }
            const tag = document.activeElement?.tagName?.toLowerCase();
            const isTyping = tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable;
            if (!isTyping && e.key === '?') {
                e.preventDefault();
                setShortcutsOpen((v) => !v);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    // Real-time user notifications via Reverb/Echo if configured
    useEffect(() => {
        if (!window.Echo || !auth?.user?.id) return;
        const channel = window.Echo.private(`App.Models.User.${auth.user.id}`);
        channel.notification((notification) => {
            addToast(notification.message || notification.title || 'New notification', 'info');
            router.reload({ only: ['notifications'] });
        });
        return () => {
            window.Echo.leave(`App.Models.User.${auth.user.id}`);
        };
    }, [auth?.user?.id, addToast]);

    const navItems = activeWorkspace
        ? [
              { label: 'Dashboard', href: `/workspaces/${activeWorkspace.id}/dashboard`, Icon: LayoutDashboard },
              { label: 'Boards', href: `/workspaces/${activeWorkspace.id}/boards`, Icon: Kanban },
              { label: 'Calendar', href: `/workspaces/${activeWorkspace.id}/calendar`, Icon: Calendar },
              { label: 'Analytics', href: `/workspaces/${activeWorkspace.id}/analytics`, Icon: BarChart3 },
              { label: 'Automations', href: `/workspaces/${activeWorkspace.id}/automations`, Icon: Zap },
              { label: 'Search', href: `/workspaces/${activeWorkspace.id}/search`, Icon: Search },
              { label: 'Settings', href: `/workspaces/${activeWorkspace.id}/settings`, Icon: Settings },
          ]
        : [{ label: 'Workspaces', href: '/workspaces', Icon: Layers }];

    const sidebarContent = (
        <div className="flex flex-col h-full bg-[#FEF9EF] border-r-2 border-[#111111]">
            {/* Brand */}
            <div className="flex items-center justify-between px-4 py-4 border-b-2 border-[#111111]">
                <Link href="/" className="flex items-center gap-2.5">
                    <span className="w-9 h-9 rounded-[8px] bg-[#FF5C00] border-2 border-[#111111] shadow-[2px_2px_0_#111111] flex items-center justify-center">
                        <Layers className="w-5 h-5 text-white" />
                    </span>
                    <span className="font-display text-[20px] font-bold tracking-[-0.02em] text-[#111111]">
                        TASKFLOW
                    </span>
                </Link>
                <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(false)}
                    className="lg:hidden p-1 text-[#111111]"
                    aria-label="Close navigation"
                >
                    <X className="w-5 h-5" />
                </button>
            </div>

            {/* Workspace Switcher */}
            <div className="p-3 border-b-2 border-[#111111] relative">
                <button
                    type="button"
                    onClick={() => setWsMenuOpen((v) => !v)}
                    className="brutal-btn w-full flex items-center justify-between gap-2 px-3 py-2 bg-white text-left"
                >
                    <div className="flex items-center gap-2 min-w-0">
                        <span
                            className="w-4 h-4 rounded-[4px] border-2 border-[#111111] shrink-0"
                            style={{ backgroundColor: activeWorkspace?.color || '#FF5C00' }}
                        />
                        <span className="text-[13px] font-bold text-[#111111] truncate">
                            {activeWorkspace?.name || 'Select Workspace'}
                        </span>
                    </div>
                    <ChevronDown className="w-4 h-4 shrink-0 text-[#111111]" />
                </button>

                {wsMenuOpen && (
                    <div className="brutal-cmd-panel absolute left-3 right-3 mt-2 bg-white border-2 border-[#111111] rounded-[10px] shadow-[4px_4px_0_#111111] z-30 p-1.5">
                        {workspaces.map((ws) => (
                            <Link
                                key={ws.id}
                                href={`/workspaces/${ws.id}/dashboard`}
                                onClick={() => setWsMenuOpen(false)}
                                className={`flex items-center gap-2 px-2.5 py-2 rounded-[6px] text-[13px] font-semibold ${
                                    activeWorkspace?.id === ws.id
                                        ? 'bg-[#FFE4D1] text-[#111111]'
                                        : 'hover:bg-[#F4EFE4] text-[#111111]'
                                }`}
                            >
                                <span
                                    className="w-3 h-3 rounded-[3px] border border-[#111111] shrink-0"
                                    style={{ backgroundColor: ws.color }}
                                />
                                <span className="truncate flex-1">{ws.name}</span>
                                <span className="text-[10px] font-mono uppercase text-[#5A5A5A]">
                                    {ws.role}
                                </span>
                            </Link>
                        ))}
                        <div className="border-t-2 border-[#F4EFE4] mt-1 pt-1">
                            <Link
                                href="/workspaces"
                                onClick={() => setWsMenuOpen(false)}
                                className="flex items-center gap-2 px-2.5 py-2 rounded-[6px] text-[12px] font-bold text-[#FF5C00] hover:bg-[#FEF9EF]"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                All / New Workspace
                            </Link>
                        </div>
                    </div>
                )}
            </div>

            {/* Navigation */}
            <nav className="flex-1 overflow-y-auto p-3 space-y-1.5">
                {navItems.map(({ label, href, Icon }) => {
                    const active = currentUrl.startsWith(href);
                    return (
                        <Link
                            key={href}
                            href={href}
                            onClick={() => setMobileSidebarOpen(false)}
                            className={`flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-[13px] font-bold border-2 transition-all duration-120 ${
                                active
                                    ? 'bg-[#FF5C00] text-white border-[#111111] shadow-[3px_3px_0_#111111]'
                                    : 'border-transparent text-[#111111] hover:bg-[#F4EFE4] hover:border-[#111111]'
                            }`}
                        >
                            <Icon className="w-4 h-4 shrink-0" />
                            <span>{label}</span>
                        </Link>
                    );
                })}
            </nav>

            {/* User Footer */}
            <div className="p-3 border-t-2 border-[#111111] bg-[#F4EFE4] flex items-center justify-between gap-2">
                <Link href="/profile" className="flex items-center gap-2.5 min-w-0 hover:opacity-80">
                    <AvatarBadge
                        name={auth?.user?.name || 'User'}
                        color={auth?.user?.avatar_color || '#FF5C00'}
                        size="sm"
                    />
                    <div className="min-w-0">
                        <p className="text-[13px] font-bold text-[#111111] truncate">
                            {auth?.user?.name}
                        </p>
                        <p className="text-[11px] text-[#5A5A5A] truncate">
                            {auth?.user?.email}
                        </p>
                    </div>
                </Link>
                <button
                    type="button"
                    onClick={() => router.post('/logout')}
                    title="Log out"
                    aria-label="Log out"
                    className="brutal-btn bg-white p-2 text-[#111111] hover:bg-[#FEE2E2]"
                >
                    <LogOut className="w-3.5 h-3.5" />
                </button>
            </div>
        </div>
    );

    return (
        <div className="min-h-screen flex bg-[#FEF9EF] text-[#111111]">
            {/* Desktop Sidebar */}
            <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
                {sidebarContent}
            </aside>

            {/* Mobile Sidebar Drawer */}
            {mobileSidebarOpen && (
                <div className="fixed inset-0 z-50 lg:hidden flex">
                    <div className="w-64 h-full relative z-10">{sidebarContent}</div>
                    <div
                        className="flex-1 bg-[#111111]/45"
                        onClick={() => setMobileSidebarOpen(false)}
                    />
                </div>
            )}

            {/* Main Content */}
            <div className="flex-1 min-w-0 flex flex-col">
                {/* Topbar */}
                <header className="sticky top-0 z-20 bg-[#FEF9EF] border-b-2 border-[#111111] px-4 lg:px-6 py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <button
                            type="button"
                            onClick={() => setMobileSidebarOpen(true)}
                            className="lg:hidden brutal-btn bg-white p-2"
                            aria-label="Open menu"
                        >
                            <Menu className="w-4 h-4" />
                        </button>
                        {title && (
                            <h1 className="font-display text-[22px] lg:text-[26px] font-bold tracking-[-0.02em] text-[#111111] truncate">
                                {title}
                            </h1>
                        )}
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                        {headerActions}
                        <button
                            type="button"
                            onClick={() => setCmdOpen(true)}
                            className="brutal-btn hidden sm:inline-flex items-center gap-2 px-3 py-1.5 bg-white text-[12px] font-semibold text-[#5A5A5A]"
                        >
                            <Search className="w-3.5 h-3.5 text-[#111111]" />
                            <span>Search</span>
                            <kbd className="px-1.5 py-0.5 text-[10px] font-mono font-bold bg-[#F4EFE4] text-[#111111] border border-[#111111] rounded-[4px]">
                                ⌘K
                            </kbd>
                        </button>
                        <button
                            type="button"
                            onClick={() => setShortcutsOpen(true)}
                            title="Keyboard shortcuts (?)"
                            aria-label="Keyboard shortcuts"
                            className="brutal-btn bg-white p-2 text-[#111111]"
                        >
                            <HelpCircle className="w-4 h-4" />
                        </button>
                        <NotificationBell notifications={notifications} />
                    </div>
                </header>

                <main className="flex-1 p-4 lg:p-6 brutal-page-enter">{children}</main>
            </div>

            <CommandPalette
                open={cmdOpen}
                onClose={() => setCmdOpen(false)}
                workspaceId={activeWorkspace?.id}
            />
            <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
            <BrutalToastContainer toasts={toasts} onDismiss={dismissToast} />
        </div>
    );
}
