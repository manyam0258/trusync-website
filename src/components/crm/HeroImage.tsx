'use client';

import Image from 'next/image';

export default function HeroImage() {
    return (
        <div className="relative max-w-6xl mx-auto mt-12 rounded-xl shadow-2xl border border-slate-200 overflow-hidden bg-white">
            <Image
                src="/assets/crm/hero-dashboard.png"
                alt="Frappe CRM dashboard"
                width={1200}
                height={800}
                sizes="(max-width: 1200px) 100vw, 1200px"
                className="w-full h-auto object-cover"
            />
        </div>
    );
}
