const base = { width: 22, height: 22, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true' } as const;

export const PlusIcon = () => <svg {...base} stroke-width={2.4}><path d="M12 5v14M5 12h14" /></svg>;
export const BackIcon = () => <svg {...base} width={20} height={20} stroke-width={2.4}><path d="M15 6l-6 6 6 6" /></svg>;
export const ChevronDownIcon = () => <svg {...base} width={16} height={16} stroke-width={2.4}><path d="M6 9l6 6 6-6" /></svg>;
export const ChevronIcon = () => <svg {...base} width={16} height={16}><path d="M9 6l6 6-6 6" /></svg>;
export const CheckIcon = () => <svg {...base} width={14} height={14} stroke-width={3.2}><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
export const HandleIcon = () => <svg {...base} width={18} height={18}><path d="M5 8h14M5 12h14M5 16h14" /></svg>;
export const TrashIcon = () => <svg {...base} width={18} height={18}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></svg>;
export const ShareIcon = () => <svg {...base} width={20} height={20}><path d="M12 15V3M7 8l5-5 5 5" /><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7" /></svg>;
export const CalendarIcon = () => <svg {...base} width={24} height={24}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></svg>;
export const SettingsIcon = () => <svg {...base} width={24} height={24}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></svg>;
export const ChartIcon = () => <svg {...base} width={24} height={24}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>;
