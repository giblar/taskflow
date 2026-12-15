import React, { useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';
import BrutalCard from '../../Components/ui/BrutalCard';
import BrutalInput from '../../Components/ui/BrutalInput';
import PressableButton from '../../Components/ui/PressableButton';
import AvatarBadge from '../../Components/ui/AvatarBadge';

const AVATAR_COLORS = ['#FF5C00', '#3B82F6', '#A855F7', '#22C55E', '#EF4444', '#111111'];

export default function Edit({ user }) {
    const [profileSaved, setProfileSaved] = useState(false);

    const profileForm = useForm({
        name: user.name || '',
        email: user.email || '',
        avatar_color: user.avatar_color || '#FF5C00',
        bio: user.bio || '',
    });

    const passwordForm = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    const submitProfile = (e) => {
        e.preventDefault();
        profileForm.put('/profile', {
            preserveScroll: true,
            onSuccess: () => {
                setProfileSaved(false);
                setTimeout(() => setProfileSaved(true), 10);
            },
        });
    };

    const submitPassword = (e) => {
        e.preventDefault();
        passwordForm.put('/profile/password', {
            preserveScroll: true,
            onSuccess: () => passwordForm.reset(),
        });
    };

    return (
        <AppLayout title="Profile Settings">
            <Head title="Profile" />

            <div className="max-w-3xl space-y-6">
                <BrutalCard className="p-6">
                    <div className="flex items-center gap-4 mb-6">
                        <AvatarBadge name={profileForm.data.name} color={profileForm.data.avatar_color} size="lg" />
                        <div>
                            <h2 className="font-display text-[20px] font-bold">Personal Details</h2>
                            <p className="text-[13px] text-[#5A5A5A]">Update your identity across workspaces.</p>
                        </div>
                    </div>

                    <form onSubmit={submitProfile} className="space-y-4">
                        <div className="grid sm:grid-cols-2 gap-4">
                            <BrutalInput
                                label="Full Name"
                                value={profileForm.data.name}
                                onChange={(e) => profileForm.setData('name', e.target.value)}
                                error={profileForm.errors.name}
                                required
                            />
                            <BrutalInput
                                label="Email"
                                type="email"
                                value={profileForm.data.email}
                                onChange={(e) => profileForm.setData('email', e.target.value)}
                                error={profileForm.errors.email}
                                required
                            />
                        </div>

                        <div>
                            <span className="block text-[12px] font-semibold uppercase tracking-[0.04em] mb-2">
                                Avatar Color
                            </span>
                            <div className="flex items-center gap-2">
                                {AVATAR_COLORS.map((color) => (
                                    <button
                                        key={color}
                                        type="button"
                                        onClick={() => profileForm.setData('avatar_color', color)}
                                        style={{ backgroundColor: color }}
                                        className={`w-8 h-8 rounded-full border-2 border-[#111111] transition-transform duration-120 ${
                                            profileForm.data.avatar_color === color
                                                ? 'scale-115 shadow-[2px_2px_0_#111111]'
                                                : 'opacity-75 hover:opacity-100'
                                        }`}
                                        aria-label={`Select color ${color}`}
                                    />
                                ))}
                            </div>
                        </div>

                        <BrutalInput
                            as="textarea"
                            rows={3}
                            label="Bio"
                            value={profileForm.data.bio}
                            onChange={(e) => profileForm.setData('bio', e.target.value)}
                            error={profileForm.errors.bio}
                            placeholder="Tell your team what you work on..."
                        />

                        <PressableButton type="submit" loading={profileForm.processing} saved={profileSaved}>
                            Save Profile
                        </PressableButton>
                    </form>
                </BrutalCard>

                <BrutalCard className="p-6">
                    <h2 className="font-display text-[20px] font-bold mb-1">Change Password</h2>
                    <p className="text-[13px] text-[#5A5A5A] mb-6">Keep your account secure with a strong password.</p>

                    <form onSubmit={submitPassword} className="space-y-4">
                        <BrutalInput
                            label="Current Password"
                            type="password"
                            value={passwordForm.data.current_password}
                            onChange={(e) => passwordForm.setData('current_password', e.target.value)}
                            error={passwordForm.errors.current_password}
                            required
                        />
                        <div className="grid sm:grid-cols-2 gap-4">
                            <BrutalInput
                                label="New Password"
                                type="password"
                                value={passwordForm.data.password}
                                onChange={(e) => passwordForm.setData('password', e.target.value)}
                                error={passwordForm.errors.password}
                                required
                            />
                            <BrutalInput
                                label="Confirm Password"
                                type="password"
                                value={passwordForm.data.password_confirmation}
                                onChange={(e) => passwordForm.setData('password_confirmation', e.target.value)}
                                error={passwordForm.errors.password_confirmation}
                                required
                            />
                        </div>
                        <PressableButton type="submit" variant="dark" loading={passwordForm.processing}>
                            Update Password
                        </PressableButton>
                    </form>
                </BrutalCard>
            </div>
        </AppLayout>
    );
}
