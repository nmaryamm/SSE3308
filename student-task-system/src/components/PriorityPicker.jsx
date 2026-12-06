import { PRIORITY_LABELS } from '../utils/constants';

export default function PriorityPicker({ value, onChange, compact = false }) {
  return (
    <div className={`priority-picker${compact ? ' compact' : ''}`} role="radiogroup" aria-label="Priority">
      {['low', 'medium', 'high'].map((p) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={value === p}
          className={`prio-option ${p}${value === p ? ' selected' : ''}`}
          onClick={() => onChange(p)}
        >
          <span className="prio-dot" />
          {PRIORITY_LABELS[p]}
        </button>
      ))}
    </div>
  );
}
