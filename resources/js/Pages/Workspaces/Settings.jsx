import React, { useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import { UserPlus, Trash2, Shield } from 'lucide-react';
import AppLayout from '../../Layouts/AppLayout';
import BrutalCard from '../../Components/ui/BrutalCard';
import BrutalInput from '../../Components/ui/BrutalInput';
import PressableButton from '../../Components/ui/PressableButton';
import AvatarBadge from '../../Components/ui/AvatarBadge';

const COLORS = ['#FF5C00', '#3B82F6', '#A855F7', '#22C55E', '#FACC15', '#EF4444'];

export default function Settings({ workspace, members = [] }) {
    const [saved, setSaved] = useState(false);

    const wsForm = useForm({
        name: workspace.name,
        description: workspace.description || '',
        color: workspace.color || '#FF5C00',
    });

    const inviteForm = useForm({
        email: '',
        role: 'member',
    });

    const submitSettings = (e) => {
        e.preventDefault();
        wsForm.put(`/workspaces/${workspace.id}/settings`, {
            preserveScroll: true,
            onSuccess: () => {
                setSaved(false);
                setTimeout(() => setSaved(true), 10);
            },
        });
    };

    const submitInvite = (e) => {
        e.preventDefault();
        inviteForm.post(`/workspaces/${workspace.id}/members`, {
            preserveScroll: true,
            onSuccess: () => inviteForm.reset('email'),
        });
    };

    const updateRole = (userId, role) => {
        router.put(`/workspaces/${workspace.id}/members/${userId}`, { role }, { preserveScroll: true });
    };

    const removeMember = (userId, name) => {
        if (!window.confirm(`Remove ${name} from ${workspace.name}?`)) return;
        router.delete(`/workspaces/${workspace.id}/members/${userId}`, { preserveScroll: true });
    };

    const deleteWorkspace = () => {
        if (!window.confirm(`Delete workspace "${workspace.name}"? This cannot be undone.`)) return;
        router.delete(`/workspaces/${workspace.id}`);
    };

    return (
        <AppLayout workspace={workspace} title="Workspace Settings">
            <Head title={`${workspace.name} — Settings`} />

            <div className="max-w-4xl space-y-6">
                {/* General Settings */}
                <BrutalCard className="p-6">
                    <h2 className="font-display text-[20px] font-bold mb-1">General</h2>
                    <p className="text-[13px] text-[#5A5A5A] mb-6">
                        Workspace identity and accent color.
                    </p>

                    <form onSubmit={submitSettings} className="space-y-4">
                        <BrutalInput
                            label="Workspace Name"
                            value={wsForm.data.name}
                            onChange={(e) => wsForm.setData('name', e.target.value)}
                            error={wsForm.errors.name}
                            disabled={!workspace.can_manage}
                            required
                        />
                        <BrutalInput
                            as="textarea"
                            rows={3}
                            label="Description"
                            value={wsForm.data.description}
                            onChange={(e) => wsForm.setData('description', e.target.value)}
                            error={wsForm.errors.description}
                            disabled={!workspace.can_manage}
                        />
                        <div>
                            <span className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-2">
                                Accent Color
                            </span>
                            <div className="flex gap-2">
                                {COLORS.map((c) => (
                                    <button
                                        key={c}
                                        type="button"
                                        disabled={!workspace.can_manage}
                                        onClick={() => wsForm.setData('color', c)}
                                        style={{ backgroundColor: c }}
                                        className={`w-8 h-8 rounded-[6px] border-2 border-[#111111] ${
                                            wsForm.data.color === c ? 'shadow-[2px_2px_0_#111111] scale-110' : 'opacity-70'
                                        }`}
                                    />
                                ))}
                            </div>
                        </div>

                        {workspace.can_manage && (
                            <PressableButton type="submit" loading={wsForm.processing} saved={saved}>
                                Save Changes
                            </PressableButton>
                        )}
                    </form>
                </BrutalCard>

                {/* Members */}
                <BrutalCard className="p-6">
                    <div className="flex items-center justify-between gap-4 mb-6">
                        <div>
                            <h2 className="font-display text-[20px] font-bold">Team Members ({members.length})</h2>
                            <p className="text-[13px] text-[#5A5A5A]">
                                Role-based permissions enforced across boards and APIs.
                            </p>
                        </div>
                        <Shield className="w-6 h-6 text-[#FF5C00]" />
                    </div>

                    {workspace.can_manage && (
                        <form onSubmit={submitInvite} className="flex flex-col sm:flex-row gap-3 mb-6 p-4 bg-[#FEF9EF] border-2 border-[#111111] rounded-[10px]">
                            <BrutalInput
                                containerClassName="flex-1"
                                placeholder="teammate@company.com"
                                type="email"
                                value={inviteForm.data.email}
                                onChange={(e) => inviteForm.setData('email', e.target.value)}
                                error={inviteForm.errors.email}
                                required
                            />
                            <select
                                value={inviteForm.data.role}
                                onChange={(e) => inviteForm.setData('role', e.target.value)}
                                className="brutal-input px-3 py-2 text-[13px] font-bold bg-white h-[42px]"
                            >
                                <option value="admin">Admin</option>
                                <option value="member">Member</option>
                                <option value="viewer">Viewer</option>
                            </select>
                            <PressableButton type="submit" loading={inviteForm.processing} className="h-[42px]">
                                <UserPlus className="w-4 h-4" />
                                Add Member
                            </PressableButton>
                        </form>
                    )}

                    <div className="divide-y-2 divide-[#F4EFE4]">
                        {members.map((m) => (
                            <div key={m.id} className="py-3 flex items-center justify-between gap-4">
                                <div className="flex items-center gap-3 min-w-0">
                                    <AvatarBadge name={m.name} color={m.avatar_color} size="md" />
                                    <div className="min-w-0">
                                        <p className="text-[14px] font-bold text-[#111111] truncate">{m.name}</p>
                                        <p className="text-[12px] text-[#5A5A5A] truncate">{m.email}</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                    {m.role === 'owner' || !workspace.can_manage ? (
                                        <span className="px-3 py-1 rounded-full bg-[#FFE4D1] border-2 border-[#111111] text-[11px] font-bold uppercase">
                                            {m.role}
                                        </span>
                                    ) : (
                                        <>
                                            <select
                                                value={m.role}
                                                onChange={(e) => updateRole(m.id, e.target.value)}
                                                className="brutal-input px-2.5 py-1 text-[12px] font-bold bg-white"
                                            >
                                                <option value="admin">Admin</option>
                                                <option value="member">Member</option>
                                                <option value="viewer">Viewer</option>
                                            </select>
                                            <PressableButton
                                                variant="danger"
                                                size="sm"
                                                onClick={() => removeMember(m.id, m.name)}
                                                aria-label={`Remove ${m.name}`}
                                            >
                                                <Trash2 className="w-3.5 h-3.5" />
                                            </PressableButton>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                </BrutalCard>

                {/* Danger Zone */}
                {workspace.is_owner && (
                    <BrutalCard className="p-6 bg-[#FEE2E2]/40">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                                <h2 className="font-display text-[18px] font-bold text-[#EF4444]">
                                    Danger Zone
                                </h2>
                                <p className="text-[13px] text-[#5A5A5A]">
                                    Deleting this workspace removes all boards, lists, and tasks.
                                </p>
                            </div>
                            <PressableButton variant="danger" onClick={deleteWorkspace}>
                                Delete Workspace
                            </PressableButton>
                        </div>
                    </BrutalCard>
                )}
            </div>
        </AppLayout>
    );
}
