import React, { useEffect, useRef, useState } from "react";
import { SITE_CONTENT } from "../content";
import { PixelIcon } from "./PixelIcons";

interface ContactDialogProps {
	open: boolean;
	onClose: () => void;
}

const CONTACT_LABELS = ["GitHub", "LinkedIn", "Email"];

// What to show under each label: the address without "https://", "www." or "mailto:".
const displayValue = (href: string) =>
	href
		.replace(/^mailto:/, "")
		.replace(/^https?:\/\/(www\.)?/, "")
		.replace(/\/$/, "");

export const ContactDialog: React.FC<ContactDialogProps> = ({ open, onClose }) => {
	const dialogRef = useRef<HTMLDivElement | null>(null);
	const closeBtnRef = useRef<HTMLButtonElement | null>(null);
	const [copied, setCopied] = useState(false);

	const contacts = CONTACT_LABELS.map((label) =>
		SITE_CONTENT.socials.find((s) => s.label === label)
	).filter((s): s is (typeof SITE_CONTENT.socials)[number] => Boolean(s));

	// While open: lock page scroll, close on Escape, keep Tab inside, restore focus after.
	useEffect(() => {
		if (!open) return;
		const trigger = document.activeElement as HTMLElement | null;
		const prevOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";
		closeBtnRef.current?.focus();

		const onKey = (e: KeyboardEvent) => {
			if (e.key === "Escape") {
				onClose();
				return;
			}
			if (e.key === "Tab" && dialogRef.current) {
				const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
					"a[href], button:not([disabled])"
				);
				if (focusable.length === 0) return;
				const first = focusable[0];
				const last = focusable[focusable.length - 1];
				if (e.shiftKey && document.activeElement === first) {
					e.preventDefault();
					last.focus();
				} else if (!e.shiftKey && document.activeElement === last) {
					e.preventDefault();
					first.focus();
				}
			}
		};
		document.addEventListener("keydown", onKey);
		return () => {
			document.removeEventListener("keydown", onKey);
			document.body.style.overflow = prevOverflow;
			setCopied(false);
			trigger?.focus({ preventScroll: true });
		};
	}, [open, onClose]);

	if (!open) return null;

	const copyEmail = async (address: string) => {
		try {
			await navigator.clipboard.writeText(address);
			setCopied(true);
			window.setTimeout(() => setCopied(false), 1800);
		} catch {
			/* Clipboard unavailable: the mail link still works. */
		}
	};

	return (
		<div
			className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/45 project-overlay"
			onClick={onClose}>
			<div
				ref={dialogRef}
				role="dialog"
				aria-modal="true"
				aria-labelledby="contact-dialog-title"
				onClick={(e) => e.stopPropagation()}
				className="contact-dialog relative w-full max-w-[440px] rounded-[var(--radius-panel)] border border-[var(--border)] bg-[var(--bg)] p-6 sm:p-7 shadow-[var(--shadow-card)]">
				<button
					ref={closeBtnRef}
					type="button"
					onClick={onClose}
					aria-label="Close"
					className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--bg-alt)] border border-[var(--border)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
					<svg viewBox="0 0 16 16" fill="none" aria-hidden="true" className="w-4 h-4">
						<path d="M3.5 3.5L12.5 12.5M12.5 3.5L3.5 12.5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
					</svg>
				</button>

				<h2
					id="contact-dialog-title"
					className="font-display text-[1.5rem] font-semibold tracking-tight text-[var(--text)]">
					Get in touch
				</h2>
				<p className="mt-1 text-[14.5px] text-[var(--text-muted)]">
					Happy to chat about roles, research or projects.
				</p>

				<ul className="mt-5 grid gap-2.5 list-none p-0 m-0">
					{contacts.map((c) => {
						const isEmail = c.href.startsWith("mailto:");
						const value = displayValue(c.href);
						return (
							<li key={c.label} className="flex items-center gap-2">
								<a
									href={c.href}
									target={isEmail ? undefined : "_blank"}
									rel={isEmail ? undefined : "noopener noreferrer"}
									className="group flex-1 min-w-0 flex items-center gap-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-alt)] px-4 py-3 transition-colors duration-150 hover:border-[var(--pop)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
									<span className="w-10 h-10 shrink-0 rounded-[12px] bg-[var(--pop-soft)] text-[var(--text)] flex items-center justify-center">
										<PixelIcon name={c.icon} className="w-5 h-5" />
									</span>
									<span className="min-w-0">
										<span className="block text-[15px] font-medium text-[var(--text)] group-hover:text-[var(--accent)] transition-colors duration-150">
											{c.label}
										</span>
										<span className="block font-mono text-[12.5px] text-[var(--text-muted)] truncate">
											{value}
										</span>
									</span>
								</a>
								{isEmail && (
									<button
										type="button"
										onClick={() => copyEmail(value)}
										aria-label={copied ? "Email address copied" : "Copy email address"}
										className="shrink-0 h-[66px] px-3 rounded-[var(--radius-card)] border border-[var(--border)] bg-[var(--bg-alt)] font-mono text-[12.5px] text-[var(--text-muted)] hover:text-[var(--text)] hover:border-[var(--pop)] transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]">
										<span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
									</button>
								)}
							</li>
						);
					})}
				</ul>
			</div>
		</div>
	);
};
