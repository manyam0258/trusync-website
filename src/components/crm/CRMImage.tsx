'use client';

import React from 'react';
import Image from 'next/image';

interface CRMImageProps {
    src: string;
    alt: string;
    className?: string;
}

export default function CRMImage({ src, alt, className }: CRMImageProps) {
    return (
        <div className={`relative aspect-[4/3] bg-slate-100 rounded-xl overflow-hidden ${className}`}>
            <Image src={src} alt={alt} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
        </div>
    );
}
