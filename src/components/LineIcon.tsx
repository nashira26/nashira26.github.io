import React from "react";
import {
	BookOpen,
	Clapperboard,
	Fish,
	Mountain,
	type LucideIcon,
} from "lucide-react";
import { PixelIconId } from "../content";
import { PixelIcon } from "./PixelIcons";

/**
 * Thin line icons (lucide-react) for the Off the clock cards, keyed by the item's
 * existing icon id in content.ts. They echo the hero's fine contour lines. Any id
 * without a line version falls back to its pixel icon.
 */
const LINE_ICONS: Partial<Record<PixelIconId, LucideIcon>> = {
	"hiking-boot": Mountain,
	"open-book": BookOpen,
	cinema: Clapperboard,
	"fish-tank": Fish,
};

/** A line icon in a small tinted tile, sized to sit beside a card title. */
export const LineIcon: React.FC<{ name: PixelIconId }> = ({ name }) => {
	const Icon = LINE_ICONS[name];
	if (!Icon) {
		return <PixelIcon name={name} className="w-[25px] h-[25px] shrink-0" />;
	}
	return (
		<span
			aria-hidden="true"
			className="w-9 h-9 shrink-0 rounded-[10px] flex items-center justify-center border border-[var(--border)] bg-[var(--accent-soft)] text-[var(--accent)]">
			<Icon className="w-[18px] h-[18px]" strokeWidth={1.6} />
		</span>
	);
};
