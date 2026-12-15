import React from 'react';
import BrutalModal from '../ui/BrutalModal';

const SHORTCUTS = [
    { keys: ['⌘K', 'Ctrl+K'], desc: 'Open global Command Palette' },
    { keys: ['C'], desc: 'Create a new task on active board' },
    { keys: ['E'], desc: 'Edit currently focused card' },
    { keys: ['↑', '↓'], desc: 'Navigate cards within a list' },
    { keys: ['←', '→'], desc: 'Move focus between lists' },
    { keys: ['Esc'], desc: 'Close modal, drawer, or cancel action' },
    { keys: ['?'], desc: 'Toggle this keyboard shortcut guide' },
];

export default function ShortcutsModal({ open, onClose }) {
    return (
        <BrutalModal
            open={open}
            onClose={onClose}
            title="Keyboard Shortcuts"
            subtitle="Navigate TASKFLOW at Linear speed."
            maxWidth="max-w-lg"
        >
            <div className="divide-y-2 divide-[#F4EFE4]">
                {SHORTCUTS.map((s) => (
                    <div key={s.desc} className="flex items-center justify-between py-3 gap-4">
                        <span className="text-[14px] font-medium text-[#111111]">{s.desc}</span>
                        <div className="flex items-center gap-1.5 shrink-0">
                            {s.keys.map((k) => (
                                <kbd
                                    key={k}
                                    className="px-2 py-1 text-[12px] font-mono font-bold bg-[#FEF9EF] border-2 border-[#111111] rounded-[6px] shadow-[2px_2px_0_#111111]"
                                >
                                    {k}
                                </kbd>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        </BrutalModal>
    );
}
