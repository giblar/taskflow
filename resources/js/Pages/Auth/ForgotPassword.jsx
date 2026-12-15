import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthLayout from '../../Layouts/AuthLayout';
import BrutalInput from '../../Components/ui/BrutalInput';
import PressableButton from '../../Components/ui/PressableButton';

export default function ForgotPassword({ status }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/forgot-password');
    };

    return (
        <AuthLayout title="Reset password" subtitle="Enter your email to receive a reset link.">
            <Head title="Forgot Password" />

            {status && (
                <div className="mb-4 p-3 rounded-[8px] bg-[#DCFCE7] border-2 border-[#111111] text-[13px] font-semibold">
                    {status}
                </div>
            )}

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
                <PressableButton type="submit" loading={processing} className="w-full">
                    Send Reset Link
                </PressableButton>
            </form>

            <div className="mt-6 text-center text-[13px]">
                <Link href="/login" className="font-bold text-[#111111] underline">
                    Back to sign in
                </Link>
            </div>
        </AuthLayout>
    );
}
