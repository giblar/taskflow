import React from 'react';
import { Layers } from 'lucide-react';

export default function AuthLayout({ title, subtitle, children }) {
    return (
        <div className="min-h-screen bg-[#FEF9EF] flex flex-col justify-center items-center p-6">
            <div className="w-full max-w-md brutal-page-enter">
                <div className="flex items-center justify-center gap-3 mb-8">
                    <div className="w-11 h-11 rounded-[10px] bg-[#FF5C00] border-2 border-[#111111] shadow-[4px_4px_0_#111111] flex items-center justify-center">
                        <Layers className="w-6 h-6 text-white" />
                    </div>
                    <span className="font-display text-[30px] font-bold tracking-[-0.02em] text-[#111111]">
                        TASKFLOW
                    </span>
                </div>

                <div className="bg-white border-2 border-[#111111] rounded-[14px] shadow-[6px_6px_0_#111111] p-8">
                    <h1 className="font-display text-[24px] font-bold tracking-[-0.01em] text-[#111111]">
                        {title}
                    </h1>
                    {subtitle && (
                        <p className="text-[14px] text-[#5A5A5A] mt-1 mb-6">{subtitle}</p>
                    )}
                    {children}
                </div>
            </div>
        </div>
    );
}
