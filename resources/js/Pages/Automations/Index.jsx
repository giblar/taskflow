import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { Zap, Plus, Trash2, Power } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import BrutalCard from '../../Components/ui/BrutalCard';
import PressableButton from '../../Components/ui/PressableButton';
import BrutalModal from '../../Components/ui/BrutalModal';
import BrutalInput from '../../Components/ui/BrutalInput';
import EmptyState from '../../Components/ui/EmptyState';
import { formatRelativeTime } from '../../Utils/formatters';

const TRIGGERS = [
    { value: 'card_moved_to_list', label: 'When a task moves to a list' },
    { value: 'card_assigned', label: 'When a member is assigned to a task' },
    { value: 'card_overdue', label: 'When a task deadline passes (overdue)' },
    { value: 'card_created', label: 'When a new task is created' },
];

const ACTIONS = [
    { value: 'mark_completed', label: 'Record completion timestamp & mark Done' },
    { value: 'mark_overdue', label: 'Flag task as Overdue' },
    { value: 'notify_assignee', label: 'Notify task assignees' },
    { value: 'notify_reviewers', label: 'Notify workspace reviewers/admins' },
    { value: 'set_priority', label: 'Escalate priority to High/Urgent' },
];

export default function Index({ workspace, automations = [], boards = [] }) {
    const [createOpen, setCreateOpen] = useState(false);

    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        board_id: '',
        trigger_type: 'card_moved_to_list',
        trigger_config: { list_name: 'Done' },
        action_type: 'mark_completed',
        action_config: { priority: 'high' },
    });

    const submit = (e) => {
        e.preventDefault();
        post(`/workspaces/${workspace.id}/automations`, {
            onSuccess: () => {
                reset();
                setCreateOpen(false);
            },
        });
    };

    const toggleRule = (id) => {
        router.post(`/workspaces/${workspace.id}/automations/${id}/toggle`, {}, { preserveScroll: true });
    };

    const deleteRule = (id) => {
        if (!window.confirm('Delete this automation rule?')) return;
        router.delete(`/workspaces/${workspace.id}/automations/${id}`, { preserveScroll: true });
    };

    return (
        <AppLayout
            workspace={workspace}
            title="Automations"
            headerActions={
                workspace.can_manage && (
                    <PressableButton size="sm" onClick={() => setCreateOpen(true)}>
                        <Plus className="w-4 h-4" />
                        New Rule
                    </PressableButton>
                )
            }
        >
            <Head title={`${workspace.name} — Automations`} />

            {automations.length === 0 ? (
                <EmptyState
                    title="No automation rules yet"
                    description="Automate repetitive status updates, reviewer notifications, and overdue alerts."
                    actionLabel={workspace.can_manage ? 'Create First Rule' : null}
                    onAction={() => setCreateOpen(true)}
                />
            ) : (
                <div className="space-y-4 max-w-4xl">
                    {automations.map((rule) => (
                        <BrutalCard key={rule.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-3">
                                <span
                                    className={`w-10 h-10 rounded-[10px] border-2 border-[#111111] flex items-center justify-center shrink-0 ${
                                        rule.is_active ? 'bg-[#FACC15]' : 'bg-[#F4EFE4]'
                                    }`}
                                >
                                    <Zap className="w-5 h-5 text-[#111111]" />
                                </span>
                                <div>
                                    <div className="flex items-center flex-wrap gap-2">
                                        <h3 className="font-display text-[17px] font-bold">{rule.name}</h3>
                                        <span
                                            className={`px-2 py-0.5 rounded-full border-2 border-[#111111] text-[10px] font-bold uppercase ${
                                                rule.is_active ? 'bg-[#22C55E]' : 'bg-[#F4EFE4]'
                                            }`}
                                        >
                                            {rule.is_active ? 'Active' : 'Paused'}
                                        </span>
                                    </div>
                                    <p className="text-[13px] text-[#5A5A5A] mt-1">
                                        <strong>When:</strong> {rule.trigger_type.replaceAll('_', ' ')}
                                        {rule.trigger_config?.list_name ? ` (${rule.trigger_config.list_name})` : ''} ·{' '}
                                        <strong>Then:</strong> {rule.action_type.replaceAll('_', ' ')}
                                    </p>
                                    <p className="text-[11px] font-mono text-[#5A5A5A] mt-1">
                                        Scope: {rule.board_name} · Runs: {rule.runs_count}
                                        {rule.last_run_at ? ` · Last run ${formatRelativeTime(rule.last_run_at)}` : ''}
                                    </p>
                                </div>
                            </div>

                            {workspace.can_manage && (
                                <div className="flex items-center gap-2 shrink-0">
                                    <PressableButton
                                        size="sm"
                                        variant={rule.is_active ? 'secondary' : 'success'}
                                        onClick={() => toggleRule(rule.id)}
                                    >
                                        <Power className="w-3.5 h-3.5" />
                                        {rule.is_active ? 'Pause' : 'Enable'}
                                    </PressableButton>
                                    <PressableButton
                                        size="sm"
                                        variant="danger"
                                        onClick={() => deleteRule(rule.id)}
                                        aria-label="Delete rule"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </PressableButton>
                                </div>
                            )}
                        </BrutalCard>
                    ))}
                </div>
            )}

            <BrutalModal
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                title="Create Automation Rule"
                subtitle="Trigger automatic actions when tasks move, get assigned, or pass deadlines."
                maxWidth="max-w-lg"
            >
                <form onSubmit={submit} className="space-y-4">
                    <BrutalInput
                        label="Rule Name"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        error={errors.name}
                        placeholder="Notify reviewers on In Review"
                        required
                    />

                    <div>
                        <label className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-1">
                            Board Scope
                        </label>
                        <select
                            value={data.board_id}
                            onChange={(e) => setData('board_id', e.target.value)}
                            className="brutal-input w-full px-3 py-2 text-[13px] font-bold bg-white"
                        >
                            <option value="">All Boards in Workspace</option>
                            {boards.map((b) => (
                                <option key={b.id} value={b.id}>
                                    {b.name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div>
                        <label className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-1">
                            Trigger
                        </label>
                        <select
                            value={data.trigger_type}
                            onChange={(e) => setData('trigger_type', e.target.value)}
                            className="brutal-input w-full px-3 py-2 text-[13px] font-bold bg-white"
                        >
                            {TRIGGERS.map((t) => (
                                <option key={t.value} value={t.value}>
                                    {t.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {data.trigger_type === 'card_moved_to_list' && (
                        <BrutalInput
                            label="Target List Name"
                            value={data.trigger_config.list_name || ''}
                            onChange={(e) =>
                                setData('trigger_config', { ...data.trigger_config, list_name: e.target.value })
                            }
                            placeholder="In Review"
                        />
                    )}

                    <div>
                        <label className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-1">
                            Action
                        </label>
                        <select
                            value={data.action_type}
                            onChange={(e) => setData('action_type', e.target.value)}
                            className="brutal-input w-full px-3 py-2 text-[13px] font-bold bg-white"
                        >
                            {ACTIONS.map((a) => (
                                <option key={a.value} value={a.value}>
                                    {a.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {data.action_type === 'set_priority' && (
                        <div>
                            <label className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-1">
                                Priority Level
                            </label>
                            <select
                                value={data.action_config.priority || 'high'}
                                onChange={(e) =>
                                    setData('action_config', { ...data.action_config, priority: e.target.value })
                                }
                                className="brutal-input w-full px-3 py-2 text-[13px] font-bold bg-white"
                            >
                                <option value="high">High</option>
                                <option value="urgent">Urgent</option>
                            </select>
                        </div>
                    )}

                    <div className="flex justify-end gap-2 pt-2">
                        <PressableButton variant="secondary" onClick={() => setCreateOpen(false)}>
                            Cancel
                        </PressableButton>
                        <PressableButton type="submit" loading={processing}>
                            Create Rule
                        </PressableButton>
                    </div>
                </form>
            </BrutalModal>
        </AppLayout>
    );
}
