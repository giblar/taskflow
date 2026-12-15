import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthLayout from '../../Layouts/AuthLayout';
import BrutalInput from '../../Components/ui/BrutalInput';
import PressableButton from '../../Components/ui/PressableButton';

export default function Login({ status }) {
    const { data, setData, post, processing, errors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const submit = (e) => {
        e.preventDefault();
        post('/login');
    };

    return (
        <AuthLayout title="Welcome back" subtitle="Log in to your TASKFLOW workspace.">
            <Head title="Log in" />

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
                    placeholder="alex@taskflow.app"
                    required
                    autoFocus
                />

                <BrutalInput
                    label="Password"
                    name="password"
                    type="password"
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    error={errors.password}
                    placeholder="••••••••"
                    required
                />

                <div className="flex items-center justify-between">
                    <label className="inline-flex items-center gap-2 text-[13px] font-medium cursor-pointer">
                        <input
                            type="checkbox"
                            checked={data.remember}
                            onChange={(e) => setData('remember', e.target.checked)}
                            className="w-4 h-4 accent-[#FF5C00]"
                        />
                        Remember me
                    </label>
                    <Link href="/forgot-password" className="text-[13px] font-semibold text-[#FF5C00] hover:underline">
                        Forgot password?
                    </Link>
                </div>

                <PressableButton type="submit" loading={processing} className="w-full" size="lg">
                    Sign In
                </PressableButton>
            </form>

            <div className="mt-6 pt-4 border-t-2 border-[#F4EFE4] text-center text-[13px] text-[#5A5A5A]">
                New to TASKFLOW?{' '}
                <Link href="/register" className="font-bold text-[#111111] underline decoration-[#FF5C00] decoration-2">
                    Create an account
                </Link>
            </div>
        </AuthLayout>
    );
}
