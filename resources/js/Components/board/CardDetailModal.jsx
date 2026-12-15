import React, { useCallback, useEffect, useState } from 'react';
import {
    CheckSquare,
    MessageSquare,
    Paperclip,
    Link2,
    History,
    Trash2,
    Plus,
    Download,
    Upload,
    AlertTriangle,
} from 'lucide-react';
import BrutalModal from '../ui/BrutalModal';
import BrutalInput from '../ui/BrutalInput';
import PressableButton from '../ui/PressableButton';
import StatusPill from '../ui/StatusPill';
import BrutalCheckbox from '../ui/BrutalCheckbox';
import AvatarBadge from '../ui/AvatarBadge';
import SkeletonBlock from '../ui/SkeletonBlock';
import { formatFileSize, formatRelativeTime, getCsrfToken } from '../../Utils/formatters';

export default function CardDetailModal({
    open,
    onClose,
    workspaceId,
    boardId,
    cardId,
    members = [],
    labels = [],
    canEdit = true,
    onMutated,
}) {
    const [loading, setLoading] = useState(false);
    const [card, setCard] = useState(null);
    const [availablePrereqs, setAvailablePrereqs] = useState([]);
    const [errorMsg, setErrorMsg] = useState('');
    const [saving, setSaving] = useState(false);
    const [savedPulse, setSavedPulse] = useState(false);

    // Editable fields
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [priority, setPriority] = useState('medium');
    const [status, setStatus] = useState('todo');
    const [startDate, setStartDate] = useState('');
    const [dueDate, setDueDate] = useState('');
    const [assigneeIds, setAssigneeIds] = useState([]);
    const [labelIds, setLabelIds] = useState([]);

    // Sub-resource inputs
    const [newChecklistTitle, setNewChecklistTitle] = useState('');
    const [newItemText, setNewItemText] = useState({});
    const [commentBody, setCommentBody] = useState('');
    const [selectedPrereqId, setSelectedPrereqId] = useState('');
    const [uploading, setUploading] = useState(false);

    const apiBase = `/workspaces/${workspaceId}/boards/${boardId}/cards/${cardId}`;

    const fetchCard = useCallback(async () => {
        if (!cardId) return;
        setLoading(true);
        setErrorMsg('');
        try {
            const res = await fetch(apiBase, { headers: { Accept: 'application/json' } });
            if (!res.ok) throw new Error('Failed to load card');
            const data = await res.json();
            const c = data.card;
            setCard(c);
            setAvailablePrereqs(data.available_prerequisites || []);
            setTitle(c.title || '');
            setDescription(c.description || '');
            setPriority(c.priority || 'medium');
            setStatus(c.status || 'todo');
            setStartDate(c.start_date || '');
            setDueDate(c.due_date || '');
            setAssigneeIds((c.assignees || []).map((u) => u.id));
            setLabelIds((c.labels || []).map((l) => l.id));
        } catch {
            setErrorMsg('Could not load task details.');
        } finally {
            setLoading(false);
        }
    }, [apiBase, cardId]);

    useEffect(() => {
        if (open && cardId) {
            fetchCard();
        }
    }, [open, cardId, fetchCard]);

    const jsonHeaders = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        'X-CSRF-TOKEN': getCsrfToken(),
    };

    const handleSave = async (e) => {
        e?.preventDefault();
        setSaving(true);
        setErrorMsg('');
        try {
            const res = await fetch(apiBase, {
                method: 'PUT',
                headers: jsonHeaders,
                body: JSON.stringify({
                    title,
                    description,
                    priority,
                    status,
                    start_date: startDate || null,
                    due_date: dueDate || null,
                    assignee_ids: assigneeIds,
                    label_ids: labelIds,
                }),
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                const firstErr = Object.values(err.errors || {})[0]?.[0] || err.message || 'Update failed.';
                setErrorMsg(firstErr);
                return;
            }
            setSavedPulse(false);
            setTimeout(() => setSavedPulse(true), 10);
            await fetchCard();
            onMutated?.();
        } finally {
            setSaving(false);
        }
    };

    const handleDeleteCard = async () => {
        if (!window.confirm('Delete this task?')) return;
        const res = await fetch(apiBase, { method: 'DELETE', headers: jsonHeaders });
        if (res.ok) {
            onMutated?.();
            onClose?.();
        }
    };

    const toggleAssignee = (uid) => {
        setAssigneeIds((prev) =>
            prev.includes(uid) ? prev.filter((id) => id !== uid) : [...prev, uid]
        );
    };

    const toggleLabel = (lid) => {
        setLabelIds((prev) =>
            prev.includes(lid) ? prev.filter((id) => id !== lid) : [...prev, lid]
        );
    };

    // Checklists
    const addChecklist = async (e) => {
        e.preventDefault();
        if (!newChecklistTitle.trim()) return;
        const res = await fetch(`${apiBase}/checklists`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ title: newChecklistTitle.trim() }),
        });
        if (res.ok) {
            setNewChecklistTitle('');
            await fetchCard();
            onMutated?.();
        }
    };

    const addChecklistItem = async (e, checklistId) => {
        e.preventDefault();
        const text = (newItemText[checklistId] || '').trim();
        if (!text) return;
        const res = await fetch(`${apiBase}/checklists/${checklistId}/items`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ title: text }),
        });
        if (res.ok) {
            setNewItemText((prev) => ({ ...prev, [checklistId]: '' }));
            await fetchCard();
            onMutated?.();
        }
    };

    const toggleChecklistItem = async (itemId) => {
        const res = await fetch(`${apiBase}/checklist-items/${itemId}/toggle`, {
            method: 'POST',
            headers: jsonHeaders,
        });
        if (res.ok) {
            await fetchCard();
            onMutated?.();
        }
    };

    const deleteChecklistItem = async (itemId) => {
        const res = await fetch(`${apiBase}/checklist-items/${itemId}`, {
            method: 'DELETE',
            headers: jsonHeaders,
        });
        if (res.ok) {
            await fetchCard();
            onMutated?.();
        }
    };

    // Dependencies
    const addDependency = async () => {
        if (!selectedPrereqId) return;
        setErrorMsg('');
        const res = await fetch(`${apiBase}/dependencies`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ depends_on_card_id: Number(selectedPrereqId) }),
        });
        if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            setErrorMsg(Object.values(err.errors || {})[0]?.[0] || 'Could not add dependency.');
            return;
        }
        setSelectedPrereqId('');
        await fetchCard();
        onMutated?.();
    };

    const removeDependency = async (prereqId) => {
        const res = await fetch(`${apiBase}/dependencies/${prereqId}`, {
            method: 'DELETE',
            headers: jsonHeaders,
        });
        if (res.ok) {
            await fetchCard();
            onMutated?.();
        }
    };

    // Comments
    const addComment = async (e) => {
        e.preventDefault();
        if (!commentBody.trim()) return;
        const res = await fetch(`${apiBase}/comments`, {
            method: 'POST',
            headers: jsonHeaders,
            body: JSON.stringify({ body: commentBody.trim() }),
        });
        if (res.ok) {
            setCommentBody('');
            await fetchCard();
            onMutated?.();
        }
    };

    const deleteComment = async (commentId) => {
        const res = await fetch(`${apiBase}/comments/${commentId}`, {
            method: 'DELETE',
            headers: jsonHeaders,
        });
        if (res.ok) {
            await fetchCard();
            onMutated?.();
        }
    };

    // Attachments
    const handleUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setUploading(true);
        setErrorMsg('');
        try {
            const formData = new FormData();
            formData.append('file', file);
            const res = await fetch(`${apiBase}/attachments`, {
                method: 'POST',
                headers: { Accept: 'application/json', 'X-CSRF-TOKEN': getCsrfToken() },
                body: formData,
            });
            if (!res.ok) {
                const err = await res.json().catch(() => ({}));
                setErrorMsg(Object.values(err.errors || {})[0]?.[0] || 'Upload failed.');
                return;
            }
            await fetchCard();
            onMutated?.();
        } finally {
            setUploading(false);
            e.target.value = '';
        }
    };

    const deleteAttachment = async (attachmentId) => {
        const res = await fetch(`${apiBase}/attachments/${attachmentId}`, {
            method: 'DELETE',
            headers: jsonHeaders,
        });
        if (res.ok) {
            await fetchCard();
            onMutated?.();
        }
    };

    return (
        <BrutalModal
            open={open}
            onClose={onClose}
            title={card ? `Task #${card.id}` : 'Task Details'}
            subtitle={card ? `In list: ${card.list_name}` : ''}
            maxWidth="max-w-4xl"
        >
            {loading && !card ? (
                <div className="space-y-4">
                    <SkeletonBlock className="h-10 w-3/4" />
                    <SkeletonBlock className="h-24 w-full" />
                    <SkeletonBlock className="h-32 w-full" />
                </div>
            ) : card ? (
                <div className="space-y-6">
                    {errorMsg && (
                        <div className="brutal-error-text flex items-center gap-2 p-3 rounded-[8px] bg-[#FEE2E2] border-2 border-[#111111] text-[13px] font-bold text-[#EF4444]">
                            <AlertTriangle className="w-4 h-4 shrink-0" />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    <div className="grid lg:grid-cols-3 gap-6">
                        {/* Left 2 columns: Core details, checklists, attachments, comments */}
                        <div className="lg:col-span-2 space-y-6">
                            <form onSubmit={handleSave} className="space-y-4">
                                <BrutalInput
                                    label="Title"
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    disabled={!canEdit}
                                    required
                                />
                                <BrutalInput
                                    as="textarea"
                                    rows={4}
                                    label="Description"
                                    value={description}
                                    onChange={(e) => setDescription(e.target.value)}
                                    disabled={!canEdit}
                                    placeholder="Add acceptance criteria, notes, or links..."
                                />

                                <div className="grid sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-1">
                                            Status
                                        </label>
                                        <select
                                            value={status}
                                            onChange={(e) => setStatus(e.target.value)}
                                            disabled={!canEdit}
                                            className="brutal-input w-full px-3 py-2 text-[13px] font-bold bg-white"
                                        >
                                            <option value="backlog">Backlog</option>
                                            <option value="todo">To Do</option>
                                            <option value="in_progress">In Progress</option>
                                            <option value="in_review">In Review</option>
                                            <option value="done">Done</option>
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-1">
                                            Priority
                                        </label>
                                        <select
                                            value={priority}
                                            onChange={(e) => setPriority(e.target.value)}
                                            disabled={!canEdit}
                                            className="brutal-input w-full px-3 py-2 text-[13px] font-bold bg-white"
                                        >
                                            <option value="low">Low</option>
                                            <option value="medium">Medium</option>
                                            <option value="high">High</option>
                                            <option value="urgent">Urgent</option>
                                        </select>
                                    </div>
                                    <BrutalInput
                                        label="Start Date"
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        disabled={!canEdit}
                                    />
                                    <BrutalInput
                                        label="Due Date"
                                        type="datetime-local"
                                        value={dueDate}
                                        onChange={(e) => setDueDate(e.target.value)}
                                        disabled={!canEdit}
                                    />
                                </div>

                                {canEdit && (
                                    <div className="flex items-center justify-between pt-2">
                                        <PressableButton type="submit" loading={saving} saved={savedPulse}>
                                            Save Changes
                                        </PressableButton>
                                        <PressableButton variant="danger" size="sm" onClick={handleDeleteCard}>
                                            <Trash2 className="w-3.5 h-3.5" />
                                            Delete Task
                                        </PressableButton>
                                    </div>
                                )}
                            </form>

                            {/* Checklists */}
                            <div className="pt-4 border-t-2 border-[#F4EFE4] space-y-4">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-display text-[16px] font-bold flex items-center gap-2">
                                        <CheckSquare className="w-4 h-4 text-[#FF5C00]" />
                                        Checklists
                                    </h3>
                                </div>

                                {(card.checklists || []).map((cl) => {
                                    const total = cl.items?.length || 0;
                                    const done = cl.items?.filter((i) => i.is_completed).length || 0;
                                    const pct = total ? Math.round((done / total) * 100) : 0;

                                    return (
                                        <div key={cl.id} className="p-4 rounded-[10px] bg-[#FEF9EF] border-2 border-[#111111]">
                                            <div className="flex items-center justify-between mb-2">
                                                <span className="font-display font-bold text-[14px]">{cl.title}</span>
                                                <span className="text-[11px] font-mono font-bold">{pct}%</span>
                                            </div>
                                            <div className="h-2 w-full bg-white border border-[#111111] rounded-full overflow-hidden mb-3">
                                                <div
                                                    className="h-full bg-[#22C55E] transition-all duration-200"
                                                    style={{ width: `${pct}%` }}
                                                />
                                            </div>
                                            <div className="space-y-2">
                                                {(cl.items || []).map((item) => (
                                                    <div key={item.id} className="flex items-center justify-between gap-2">
                                                        <BrutalCheckbox
                                                            checked={item.is_completed}
                                                            onChange={() => toggleChecklistItem(item.id)}
                                                            label={item.title}
                                                            disabled={!canEdit}
                                                        />
                                                        {canEdit && (
                                                            <button
                                                                type="button"
                                                                onClick={() => deleteChecklistItem(item.id)}
                                                                className="text-[#5A5A5A] hover:text-[#EF4444] p-1"
                                                                aria-label="Delete checklist item"
                                                            >
                                                                <Trash2 className="w-3.5 h-3.5" />
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                            {canEdit && (
                                                <form onSubmit={(e) => addChecklistItem(e, cl.id)} className="flex gap-2 mt-3">
                                                    <input
                                                        value={newItemText[cl.id] || ''}
                                                        onChange={(e) =>
                                                            setNewItemText((prev) => ({ ...prev, [cl.id]: e.target.value }))
                                                        }
                                                        placeholder="Add checklist item..."
                                                        className="brutal-input flex-1 px-2.5 py-1.5 text-[13px]"
                                                    />
                                                    <PressableButton type="submit" size="sm" variant="secondary">
                                                        Add
                                                    </PressableButton>
                                                </form>
                                            )}
                                        </div>
                                    );
                                })}

                                {canEdit && (
                                    <form onSubmit={addChecklist} className="flex gap-2">
                                        <input
                                            value={newChecklistTitle}
                                            onChange={(e) => setNewChecklistTitle(e.target.value)}
                                            placeholder="New checklist title..."
                                            className="brutal-input flex-1 px-3 py-1.5 text-[13px]"
                                        />
                                        <PressableButton type="submit" size="sm" variant="muted">
                                            <Plus className="w-3.5 h-3.5" />
                                            Checklist
                                        </PressableButton>
                                    </form>
                                )}
                            </div>

                            {/* Attachments */}
                            <div className="pt-4 border-t-2 border-[#F4EFE4] space-y-3">
                                <div className="flex items-center justify-between">
                                    <h3 className="font-display text-[16px] font-bold flex items-center gap-2">
                                        <Paperclip className="w-4 h-4 text-[#FF5C00]" />
                                        Attachments ({card.attachments?.length || 0})
                                    </h3>
                                    {canEdit && (
                                        <label className="brutal-btn inline-flex items-center gap-1.5 px-3 py-1.5 bg-white text-[12px] font-bold cursor-pointer">
                                            <Upload className="w-3.5 h-3.5" />
                                            {uploading ? 'Uploading...' : 'Upload File'}
                                            <input type="file" className="hidden" onChange={handleUpload} disabled={uploading} />
                                        </label>
                                    )}
                                </div>
                                {(card.attachments || []).length > 0 && (
                                    <div className="space-y-2">
                                        {card.attachments.map((att) => (
                                            <div
                                                key={att.id}
                                                className="flex items-center justify-between gap-3 p-2.5 rounded-[8px] bg-[#F4EFE4] border-2 border-[#111111]"
                                            >
                                                <div className="min-w-0">
                                                    <p className="text-[13px] font-bold truncate">{att.original_name}</p>
                                                    <p className="text-[11px] font-mono text-[#5A5A5A]">
                                                        {formatFileSize(att.file_size)} · {att.user?.name}
                                                    </p>
                                                </div>
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <a
                                                        href={att.download_url}
                                                        className="brutal-btn bg-white p-1.5"
                                                        title="Download"
                                                    >
                                                        <Download className="w-3.5 h-3.5" />
                                                    </a>
                                                    {canEdit && (
                                                        <button
                                                            type="button"
                                                            onClick={() => deleteAttachment(att.id)}
                                                            className="brutal-btn bg-white p-1.5 text-[#EF4444]"
                                                            title="Delete attachment"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Comments */}
                            <div className="pt-4 border-t-2 border-[#F4EFE4] space-y-3">
                                <h3 className="font-display text-[16px] font-bold flex items-center gap-2">
                                    <MessageSquare className="w-4 h-4 text-[#FF5C00]" />
                                    Comments ({card.comments?.length || 0})
                                </h3>

                                {canEdit && (
                                    <form onSubmit={addComment} className="space-y-2">
                                        <textarea
                                            rows={2}
                                            value={commentBody}
                                            onChange={(e) => setCommentBody(e.target.value)}
                                            placeholder="Write a comment... Use @Name to mention teammates"
                                            className="brutal-input w-full px-3 py-2 text-[13px]"
                                        />
                                        <PressableButton type="submit" size="sm">
                                            Post Comment
                                        </PressableButton>
                                    </form>
                                )}

                                <div className="space-y-2.5">
                                    {(card.comments || []).map((c) => (
                                        <div key={c.id} className="p-3 rounded-[10px] bg-white border-2 border-[#111111]">
                                            <div className="flex items-center justify-between gap-2 mb-1.5">
                                                <div className="flex items-center gap-2">
                                                    <AvatarBadge
                                                        name={c.user?.name || 'User'}
                                                        color={c.user?.avatar_color}
                                                        size="xs"
                                                    />
                                                    <span className="text-[13px] font-bold">{c.user?.name}</span>
                                                    <span className="text-[11px] font-mono text-[#5A5A5A]">
                                                        {formatRelativeTime(c.created_at)}
                                                    </span>
                                                </div>
                                                {c.can_delete && (
                                                    <button
                                                        type="button"
                                                        onClick={() => deleteComment(c.id)}
                                                        className="text-[#5A5A5A] hover:text-[#EF4444]"
                                                        aria-label="Delete comment"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                            <p className="text-[13px] text-[#111111] whitespace-pre-wrap">{c.body}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Right column: Assignees, Labels, Dependencies, Activity */}
                        <div className="space-y-5">
                            {/* Assignees */}
                            <div className="p-4 rounded-[10px] bg-[#FEF9EF] border-2 border-[#111111]">
                                <h4 className="text-[12px] font-bold uppercase tracking-[0.04em] mb-2.5">
                                    Assignees
                                </h4>
                                <div className="space-y-1.5">
                                    {members.map((m) => {
                                        const selected = assigneeIds.includes(m.id);
                                        return (
                                            <button
                                                key={m.id}
                                                type="button"
                                                disabled={!canEdit}
                                                onClick={() => toggleAssignee(m.id)}
                                                className={`w-full flex items-center gap-2 px-2.5 py-1.5 rounded-[8px] border-2 text-left text-[12px] font-bold transition-colors duration-120 ${
                                                    selected
                                                        ? 'bg-[#FFE4D1] border-[#111111]'
                                                        : 'bg-white border-transparent hover:border-[#111111]'
                                                }`}
                                            >
                                                <AvatarBadge name={m.name} color={m.avatar_color} size="xs" />
                                                <span className="truncate flex-1">{m.name}</span>
                                                {selected && <span className="text-[#FF5C00]">✓</span>}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Labels */}
                            <div className="p-4 rounded-[10px] bg-[#FEF9EF] border-2 border-[#111111]">
                                <h4 className="text-[12px] font-bold uppercase tracking-[0.04em] mb-2.5">
                                    Labels
                                </h4>
                                <div className="flex flex-wrap gap-1.5">
                                    {labels.map((l) => {
                                        const selected = labelIds.includes(l.id);
                                        return (
                                            <button
                                                key={l.id}
                                                type="button"
                                                disabled={!canEdit}
                                                onClick={() => toggleLabel(l.id)}
                                                style={{
                                                    backgroundColor: selected ? l.color : '#FFFFFF',
                                                    color: selected ? '#FFFFFF' : '#111111',
                                                }}
                                                className="px-2.5 py-1 rounded-full border-2 border-[#111111] text-[11px] font-bold uppercase tracking-[0.03em]"
                                            >
                                                {l.name}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Dependencies */}
                            <div className="p-4 rounded-[10px] bg-[#FEF9EF] border-2 border-[#111111] space-y-2.5">
                                <h4 className="text-[12px] font-bold uppercase tracking-[0.04em] flex items-center gap-1.5">
                                    <Link2 className="w-3.5 h-3.5 text-[#FF5C00]" />
                                    Blocked By
                                </h4>
                                {(card.dependencies || []).length === 0 ? (
                                    <p className="text-[12px] text-[#5A5A5A]">No blocking tasks.</p>
                                ) : (
                                    <div className="space-y-1.5">
                                        {card.dependencies.map((dep) => (
                                            <div
                                                key={dep.id}
                                                className="flex items-center justify-between gap-2 p-2 rounded-[6px] bg-white border border-[#111111] text-[12px]"
                                            >
                                                <div className="min-w-0">
                                                    <p className="font-bold truncate">{dep.title}</p>
                                                    <StatusPill status={dep.status} className="mt-1 scale-90 origin-left" />
                                                </div>
                                                {canEdit && (
                                                    <button
                                                        type="button"
                                                        onClick={() => removeDependency(dep.id)}
                                                        className="text-[#EF4444] p-1"
                                                        title="Remove dependency"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {canEdit && availablePrereqs.length > 0 && (
                                    <div className="flex gap-1.5 pt-1">
                                        <select
                                            value={selectedPrereqId}
                                            onChange={(e) => setSelectedPrereqId(e.target.value)}
                                            className="brutal-input flex-1 px-2 py-1 text-[12px] bg-white"
                                        >
                                            <option value="">Link prerequisite...</option>
                                            {availablePrereqs.map((p) => (
                                                <option key={p.id} value={p.id}>
                                                    {p.title}
                                                </option>
                                            ))}
                                        </select>
                                        <PressableButton size="sm" variant="secondary" onClick={addDependency}>
                                            Add
                                        </PressableButton>
                                    </div>
                                )}
                            </div>

                            {/* Activity Feed */}
                            <div className="p-4 rounded-[10px] bg-white border-2 border-[#111111]">
                                <h4 className="text-[12px] font-bold uppercase tracking-[0.04em] flex items-center gap-1.5 mb-2.5">
                                    <History className="w-3.5 h-3.5 text-[#FF5C00]" />
                                    Activity
                                </h4>
                                <div className="space-y-2 max-h-48 overflow-y-auto">
                                    {(card.activities || []).map((act) => (
                                        <div key={act.id} className="text-[12px] leading-snug">
                                            <p className="text-[#111111] font-medium">{act.description}</p>
                                            <span className="text-[10px] font-mono text-[#5A5A5A]">
                                                {formatRelativeTime(act.created_at)}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ) : null}
        </BrutalModal>
    );
}
