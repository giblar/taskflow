import React from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import AuthLayout from '../../Layouts/AuthLayout';
import BrutalInput from '../../Components/ui/BrutalInput';
import PressableButton from '../../Components/ui/PressableButton';

export default function Register() {
    const { data, setData, post, processing, errors } = useForm({
        name: '',
        email: '',
        password: '',
        password_confirmation: '',
    });

    const submit = (e) => {
        e.preventDefault();
        post('/register');
    };

    return (
        <AuthLayout title="Create your account" subtitle="Start organizing your team in seconds.">
            <Head title="Register" />

            <form onSubmit={submit} className="space-y-4">
                <BrutalInput
                    label="Full Name"
                    name="name"
                    value={data.name}
                    onChange={(e) => setData('name', e.target.value)}
                    error={errors.name}
                    placeholder="Alex Rivera"
                    required
                    autoFocus
                />

                <BrutalInput
                    label="Email"
                    name="email"
                    type="email"
                    value={data.email}
                    onChange={(e) => setData('email', e.target.value)}
                    error={errors.email}
                    placeholder="alex@company.com"
                    required
                />

                <BrutalInput
                    label="Password"
                    name="password"
                    type="password"
                    value={data.password}
                    onChange={(e) => setData('password', e.target.value)}
                    error={errors.password}
                    placeholder="At least 8 characters"
                    required
                />

                <BrutalInput
                    label="Confirm Password"
                    name="password_confirmation"
                    type="password"
                    value={data.password_confirmation}
                    onChange={(e) => setData('password_confirmation', e.target.value)}
                    error={errors.password_confirmation}
                    placeholder="Repeat password"
                    required
                />

                <PressableButton type="submit" loading={processing} className="w-full" size="lg">
                    Create Workspace
                </PressableButton>
            </form>

            <div className="mt-6 pt-4 border-t-2 border-[#F4EFE4] text-center text-[13px] text-[#5A5A5A]">
                Already have an account?{' '}
                <Link href="/login" className="font-bold text-[#111111] underline decoration-[#FF5C00] decoration-2">
                    Sign in
                </Link>
            </div>
        </AuthLayout>
    );
}
