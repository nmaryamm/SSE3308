import { useState } from 'react';
import Icon from './Icon';
import PriorityPicker from './PriorityPicker';
import { DUE_SHORTCUTS, daysFromNow, todayStr } from '../utils/dates';
import { dueFromSetting } from '../utils/settings';

/** "What do you need to do?" box. Expands to show due date, priority, subject and note when focused. */
export default function TaskForm({ onAdd, subjects, inputRef, defaultPriority = 'medium', defaultDue = 'none' }) {
  const [title, setTitle] = useState('');
  const [dueDate, setDueDate] = useState(() => dueFromSetting(defaultDue));
  const [priority, setPriority] = useState(defaultPriority);
  const [subject, setSubject] = useState('');
  const [notes, setNotes] = useState('');
  const [showNote, setShowNote] = useState(false);
  const [busy, setBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);

  const untouched =
    !title.trim() && dueDate === dueFromSetting(defaultDue) && !subject.trim() && !notes.trim() && priority === defaultPriority;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    setBusy(true);
    const ok = await onAdd({
      title: title.trim(),
      dueDate: dueDate || null,
      priority,
      subject: subject.trim(),
      notes: notes.trim(),
    });
    setBusy(false);
    if (ok) {
      setTitle('');
      setNotes('');
      setDueDate(dueFromSetting(defaultDue));
      setPriority(defaultPriority);
      setShowNote(false);
      inputRef?.current?.focus();
    }
  }

  return (
    <form
      className={`task-form-card${expanded ? ' expanded' : ''}`}
      onSubmit={handleSubmit}
      onFocus={() => setExpanded(true)}
      onBlur={(e) => {
        const form = e.currentTarget;
        setTimeout(() => {
          if (!form.contains(document.activeElement) && untouched) setExpanded(false);
        }, 150);
      }}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && untouched) {
          setExpanded(false);
          e.target.blur();
        }
      }}
    >
      <div className="task-form-main">
        <input
          ref={inputRef}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="What do you need to do?"
          aria-label="Task title"
          maxLength={100}
        />
        <button type="submit" className="btn-primary" disabled={!title.trim() || busy}>
          <Icon name="plus" /> {busy ? 'Adding...' : 'Add Task'}
        </button>
      </div>

      {expanded && (
        <div className="task-form-options">
          <div className="option-group">
            <label className="date-input">
              <Icon name="calendar" />
              <input
                type="date"
                value={dueDate}
                min="2000-01-01"
                max="2100-12-31"
                onChange={(e) => setDueDate(e.target.value)}
                aria-label="Due date"
              />
            </label>
            {DUE_SHORTCUTS.map((s) => {
              const value = s.days === 0 ? todayStr() : daysFromNow(s.days);
              return (
                <button
                  key={s.label}
                  type="button"
                  className={`chip-btn${dueDate === value ? ' active' : ''}`}
                  onClick={() => setDueDate(dueDate === value ? '' : value)}
                >
                  {s.label}
                </button>
              );
            })}
          </div>
          <PriorityPicker value={priority} onChange={setPriority} compact />
          <label className="subject-input">
            <Icon name="tag" />
            <input
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Subject"
              aria-label="Subject"
              maxLength={40}
              list="subject-options"
            />
          </label>
          <datalist id="subject-options">
            {subjects.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
          <button type="button" className={`chip-btn${showNote ? ' active' : ''}`} onClick={() => setShowNote((v) => !v)}>
            <Icon name="note" /> {showNote ? 'Hide note' : 'Add note'}
          </button>
        </div>
      )}

      {expanded && showNote && (
        <textarea
          className="notes-input"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Extra details, links or steps (optional)"
          aria-label="Notes"
          maxLength={500}
          rows={3}
        />
      )}
    </form>
  );
}
