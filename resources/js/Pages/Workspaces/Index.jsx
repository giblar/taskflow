import React, { useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import { Plus, Users, Kanban, ArrowRight } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import BrutalCard from '../../Components/ui/BrutalCard';
import PressableButton from '../../Components/ui/PressableButton';
import BrutalModal from '../../Components/ui/BrutalModal';
import BrutalInput from '../../Components/ui/BrutalInput';
import EmptyState from '../../Components/ui/EmptyState';

const COLORS = ['#FF5C00', '#3B82F6', '#A855F7', '#22C55E', '#FACC15', '#EF4444'];

export default function Index({ allWorkspaces = [] }) {
    const [createOpen, setCreateOpen] = useState(false);
    const { data, setData, post, processing, errors, reset } = useForm({
        name: '',
        description: '',
        color: '#FF5C00',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/workspaces', {
            onSuccess: () => {
                reset();
                setCreateOpen(false);
            },
        });
    };

    return (
        <AppLayout
            title="Workspaces"
            headerActions={
                <PressableButton onClick={() => setCreateOpen(true)} size="sm">
                    <Plus className="w-4 h-4" />
                    New Workspace
                </PressableButton>
            }
        >
            <Head title="Workspaces" />

            {allWorkspaces.length === 0 ? (
                <EmptyState
                    title="No workspaces yet"
                    description="Create a workspace to organize boards, invite teammates, and track tasks."
                    actionLabel="Create Workspace"
                    onAction={() => setCreateOpen(true)}
                />
            ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {allWorkspaces.map((ws) => (
                        <Link key={ws.id} href={`/workspaces/${ws.id}/dashboard`}>
                            <BrutalCard interactive className="p-6 h-full flex flex-col justify-between">
                                <div>
                                    <div className="flex items-center justify-between gap-2 mb-4">
                                        <span
                                            className="w-10 h-10 rounded-[8px] border-2 border-[#111111] shadow-[2px_2px_0_#111111]"
                                            style={{ backgroundColor: ws.color }}
                                        />
                                        <span className="px-2.5 py-0.5 rounded-full bg-[#F4EFE4] border-2 border-[#111111] text-[11px] font-bold uppercase tracking-[0.04em]">
                                            {ws.role}
                                        </span>
                                    </div>
                                    <h2 className="font-display text-[20px] font-bold text-[#111111]">
                                        {ws.name}
                                    </h2>
                                    <p className="text-[13px] text-[#5A5A5A] mt-1 line-clamp-2">
                                        {ws.description || 'No description provided.'}
                                    </p>
                                </div>

                                <div className="mt-6 pt-4 border-t-2 border-[#F4EFE4] flex items-center justify-between text-[12px] font-semibold text-[#5A5A5A]">
                                    <div className="flex items-center gap-4">
                                        <span className="inline-flex items-center gap-1">
                                            <Kanban className="w-3.5 h-3.5 text-[#111111]" />
                                            {ws.boards_count} boards
                                        </span>
                                        <span className="inline-flex items-center gap-1">
                                            <Users className="w-3.5 h-3.5 text-[#111111]" />
                                            {ws.members_count} members
                                        </span>
                                    </div>
                                    <ArrowRight className="w-4 h-4 text-[#111111]" />
                                </div>
                            </BrutalCard>
                        </Link>
                    ))}
                </div>
            )}

            <BrutalModal
                open={createOpen}
                onClose={() => setCreateOpen(false)}
                title="Create Workspace"
                subtitle="Spaces group your boards, team members, and automations."
                maxWidth="max-w-lg"
            >
                <form onSubmit={submit} className="space-y-4">
                    <BrutalInput
                        label="Workspace Name"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        error={errors.name}
                        placeholder="Acme Product Team"
                        required
                        autoFocus
                    />
                    <BrutalInput
                        as="textarea"
                        rows={3}
                        label="Description"
                        value={data.description}
                        onChange={(e) => setData('description', e.target.value)}
                        error={errors.description}
                        placeholder="What will your team track here?"
                    />
                    <div>
                        <span className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-2">
                            Accent Color
                        </span>
                        <div className="flex gap-2">
                            {COLORS.map((color) => (
                                <button
                                    key={color}
                                    type="button"
                                    onClick={() => setData('color', color)}
                                    style={{ backgroundColor: color }}
                                    className={`w-8 h-8 rounded-[6px] border-2 border-[#111111] ${
                                        data.color === color ? 'shadow-[2px_2px_0_#111111] scale-110' : 'opacity-70'
                                    }`}
                                />
                            ))}
                        </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                        <PressableButton variant="secondary" onClick={() => setCreateOpen(false)}>
                            Cancel
                        </PressableButton>
                        <PressableButton type="submit" loading={processing}>
                            Create Workspace
                        </PressableButton>
                    </div>
                </form>
            </BrutalModal>
        </AppLayout>
    );
}
