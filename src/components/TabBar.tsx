import { CalendarIcon, PeopleIcon } from './Icons';

export type Tab = 'shifts' | 'team';

export function TabBar({ active, onSelect }: { active: Tab; onSelect: (t: Tab) => void }) {
  return (
    <nav class="tabbar" aria-label="Bereiche">
      <button type="button" class={active === 'shifts' ? 'active' : ''} aria-current={active === 'shifts' ? 'page' : undefined} onClick={() => onSelect('shifts')}>
        <CalendarIcon />
        Schichten
      </button>
      <button type="button" class={active === 'team' ? 'active' : ''} aria-current={active === 'team' ? 'page' : undefined} onClick={() => onSelect('team')}>
        <PeopleIcon />
        Team
      </button>
    </nav>
  );
}
