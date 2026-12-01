export function Segmented<V extends string>({
  options,
  value,
  onChange,
  label,
  compact = false,
}: {
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
  label: string;
  /** Smaller, wrapping labels for more than two options. */
  compact?: boolean;
}) {
  return (
    <div
      class={compact ? 'segmented compact' : 'segmented'}
      role="group"
      aria-label={label}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
    >
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} class={value === o.value ? 'active' : ''} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
