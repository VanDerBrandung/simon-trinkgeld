import { parseTime } from '../domain/time';

type Props = {
  id?: string;
  class?: string;
  'aria-label': string;
  /** "HH:MM", 24h. */
  value: string;
  onCommit: (v: string) => void;
};

/**
 * Native time input. Only valid "HH:MM" values are committed; an empty or
 * invalid value (e.g. iOS "Zurücksetzen") reverts the field to `value`.
 */
export function TimeField({ value, onCommit, id, class: className, 'aria-label': ariaLabel }: Props) {
  const commitOrRevert = (el: HTMLInputElement) => {
    const v = el.value;
    if (parseTime(v) === null) {
      el.value = value;
      return;
    }
    if (v !== value) onCommit(v);
  };

  return (
    <input
      id={id}
      type="time"
      aria-label={ariaLabel}
      class={`time-field${className ? ` ${className}` : ''}`}
      value={value}
      onChange={(e) => commitOrRevert(e.currentTarget)}
      onBlur={(e) => commitOrRevert(e.currentTarget)}
    />
  );
}
