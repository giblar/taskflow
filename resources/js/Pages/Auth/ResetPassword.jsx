import React from 'react';
import { Head, useForm } from '@inertiajs/react';
import AuthLayout from '../../Layouts/AuthLayout';
import BrutalInput from '../../Components/ui/BrutalInput';
import PressableButton from '../../Components/ui/PressableButton';

export default function ResetPassword({ token, email }) {
    const { data, setData, post, processing, errors } = useForm({
        token,
        email: email || '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/reset-password');
    };

    return (
        <AuthLayout title="Choose new password" subtitle="Enter a strong new password for your account.">
            <Head title="Reset Password" />

            <form onSubmit={submit} className="space-y-4">
                <BrutalInput
                    label="Email"
                    name="email"
                    type="email"
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                    error={errors.email}
                    required
                />
                <BrutalInput
                    label="New Password"
                    name="password"
                    type="password"
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    error={errors.password}
                    required
                />
                <BrutalInput
                    label="Confirm Password"
                    name="password_confirmation"
                    type="password"
                    value={data.password_confirmation}
                    onChange={(e) => setData('password_confirmation', e.target.value)}
                    error={errors.password_confirmation}
                    required
                />
                <PressableButton type="submit" loading={processing} className="w-full">
                    Update Password
                </PressableButton>
            </form>
        </AuthLayout>
    );
}
