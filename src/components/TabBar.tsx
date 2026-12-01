import { CalendarIcon, ChartIcon, SettingsIcon } from './Icons';

export type Tab = 'shifts' | 'analytics' | 'team';

const TABS: { tab: Tab; label: string; Icon: () => preact.JSX.Element }[] = [
  { tab: 'shifts', label: 'Schichten', Icon: CalendarIcon },
  { tab: 'analytics', label: 'Auswertung', Icon: ChartIcon },
  { tab: 'team', label: 'Einstellungen', Icon: SettingsIcon },
];

export function TabBar({ active, onSelect }: { active: Tab; onSelect: (t: Tab) => void }) {
  return (
    <nav class="tabbar" aria-label="Bereiche">
      {TABS.map(({ tab, label, Icon }) => (
        <button key={tab} type="button" class={active === tab ? 'active' : ''} aria-current={active === tab ? 'page' : undefined} onClick={() => onSelect(tab)}>
          <Icon />
          {label}
        </button>
      ))}
    </nav>
  );
}
