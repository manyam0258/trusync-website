"use client";

import type { ComponentProps, MouseEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

/** Opens the enquiry form: the one on this page when it has one, otherwise the one on the home page. */
export function ContactLink({ onClick, ...props }: Omit<ComponentProps<typeof Link>, "href">) {
    const router = useRouter();

    const handleClick = (e: MouseEvent<HTMLAnchorElement>) => {
        onClick?.(e);
        // Leave "open in a new tab" and similar clicks to the browser.
        if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const form = document.getElementById("contact");
        if (!form) return;
        e.preventDefault();
        // The router does not scroll again when the address already ends in #contact.
        if (window.location.hash === "#contact") form.scrollIntoView();
        else router.push("#contact");
    };

    return <Link {...props} href="/#contact" onClick={handleClick} />;
}
