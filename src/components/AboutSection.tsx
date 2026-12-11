import React from "react";
import { PixelIconId } from "../content";
import { PixelIcon } from "./PixelIcons";

interface AboutSectionProps {
	id: string;
	title: string;
	icon: PixelIconId;
	paragraphs: readonly string[];
	facts: readonly { label: string; value: string }[];
}

/** Full-width "About me": the story on the left, a short facts card on the right. */
export const AboutSection: React.FC<AboutSectionProps> = ({
	id,
	title,
	icon,
	paragraphs,
	facts,
}) => (
	<section
		id={id}
		className="scroll-mt-20 border-t border-[var(--border)] py-9">
		<div className="flex items-center gap-3 mb-5">
			<PixelIcon name={icon} className="w-[28px] h-[28px] shrink-0" />
			<h2 className="font-display text-[1.45rem] font-semibold tracking-tight text-[var(--text)]">
				{title}
			</h2>
		</div>

		<div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_300px] gap-6 lg:gap-10 items-start">
			<div className="space-y-3.5 text-[16px] leading-[1.7] text-[var(--text)] max-w-[70ch]">
				{paragraphs.map((p, i) => (
					<p key={i}>{p}</p>
				))}
			</div>

			{/* <aside className="rounded-[16px] border border-[var(--border)] bg-[var(--bg-alt)] p-4 lg:sticky lg:top-24">
				<dl className="space-y-3">
					{facts.map((f) => (
						<div key={f.label}>
							<dt className="text-[12.5px] text-[var(--accent)]">{f.label}</dt>
							<dd className="mt-0.5 text-[14.5px] leading-[1.5] text-[var(--text)]">
								{f.value}
							</dd>
						</div>
					))}
				</dl>
			</aside> */}
		</div>
	</section>
);
