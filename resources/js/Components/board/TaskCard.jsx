import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import {
    Calendar,
    CheckSquare,
    MessageSquare,
    Paperclip,
    Lock,
} from 'lucide-react';
import PriorityStripe from '../ui/PriorityStripe';
import AvatarBadge from '../ui/AvatarBadge';
import { formatShortDate } from '../../Utils/formatters';

export default function TaskCard({
    card,
    onOpen,
    isFocused = false,
    isOverlay = false,
    disabled = false,
}) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({
        id: `card-${card.id}`,
        data: { type: 'card', card },
        disabled: disabled || isOverlay,
    });

    const style = isOverlay
        ? { transform: 'scale(1.03) rotate(1.2deg)' }
        : {
              transform: CSS.Transform.toString(transform),
              transition: transition || 'transform 320ms cubic-bezier(0.34, 1.56, 0.64, 1)',
          };

    if (isDragging && !isOverlay) {
        return (
            <div
                ref={setNodeRef}
                style={style}
                className="h-24 rounded-[10px] border-2 border-dashed border-[#111111]/40 bg-[#FFE4D1]/40"
            />
        );
    }

    return (
        <div
            ref={setNodeRef}
            style={style}
            {...attributes}
            {...listeners}
            onClick={() => onOpen?.(card)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onOpen?.(card);
                }
            }}
            className={`group flex bg-white border-2 border-[#111111] rounded-[10px] select-none cursor-grab active:cursor-grabbing ${
                isOverlay
                    ? 'shadow-[8px_8px_0_#111111]'
                    : 'shadow-[4px_4px_0_#111111] brutal-card-interactive'
            } ${isFocused ? 'ring-2 ring-[#FF5C00] ring-offset-2' : ''}`}
        >
            <PriorityStripe priority={card.priority} />

            <div className="p-3 flex-1 min-w-0">
                {/* Labels */}
                {card.labels?.length > 0 && (
                    <div className="flex flex-wrap gap-1 mb-2">
                        {card.labels.map((label) => (
                            <span
                                key={label.id}
                                style={{ backgroundColor: label.color }}
                                className="px-2 py-0.5 rounded-full border border-[#111111] text-[10px] font-bold uppercase tracking-[0.04em] text-white"
                            >
                                {label.name}
                            </span>
                        ))}
                    </div>
                )}

                <h4 className="text-[14px] font-bold text-[#111111] leading-snug break-words">
                    {card.title}
                </h4>

                {/* Blocked indicator */}
                {card.blocked_by_count > 0 && (
                    <div className="mt-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-[6px] bg-[#FEE2E2] border border-[#111111] text-[10px] font-bold text-[#EF4444] uppercase">
                        <Lock className="w-3 h-3" />
                        Blocked ({card.blocked_by_count})
                    </div>
                )}

                {/* Meta Footer */}
                <div className="mt-3 flex items-center justify-between gap-2">
                    <div className="flex items-center flex-wrap gap-2 text-[11px] font-semibold text-[#5A5A5A]">
                        {card.due_date && (
                            <span
                                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[5px] border border-[#111111] ${
                                    card.is_overdue
                                        ? 'bg-[#EF4444] text-white'
                                        : card.status === 'done'
                                        ? 'bg-[#DCFCE7] text-[#111111]'
                                        : 'bg-[#F4EFE4] text-[#111111]'
                                }`}
                            >
                                <Calendar className="w-3 h-3" />
                                {formatShortDate(card.due_date)}
                            </span>
                        )}

                        {card.checklist_total > 0 && (
                            <span className="inline-flex items-center gap-1">
                                <CheckSquare className="w-3.5 h-3.5 text-[#111111]" />
                                {card.checklist_done}/{card.checklist_total}
                            </span>
                        )}

                        {card.comments_count > 0 && (
                            <span className="inline-flex items-center gap-0.5">
                                <MessageSquare className="w-3.5 h-3.5" />
                                {card.comments_count}
                            </span>
                        )}

                        {card.attachments_count > 0 && (
                            <span className="inline-flex items-center gap-0.5">
                                <Paperclip className="w-3.5 h-3.5" />
                                {card.attachments_count}
                            </span>
                        )}
                    </div>

                    {card.assignees?.length > 0 && (
                        <div className="flex -space-x-1.5 shrink-0">
                            {card.assignees.slice(0, 3).map((u) => (
                                <AvatarBadge
                                    key={u.id}
                                    name={u.name}
                                    color={u.avatar_color}
                                    size="xs"
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
