import { useEffect, useRef, useState } from 'react';
import Icon from './Icon';
import PriorityPicker from './PriorityPicker';

/** "Edit task" pop-up. */
export default function TaskModal({ task, subjects, onSave, onClose }) {
  const [values, setValues] = useState({
    title: task.title || '',
    notes: task.notes || '',
    subject: task.subject || '',
    dueDate: task.due_date || '',
    priority: task.priority || 'medium',
  });
  const [busy, setBusy] = useState(false);
  const titleRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const set = (field) => (value) => setValues((v) => ({ ...v, [field]: value }));

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    titleRef.current?.focus();
    const onKey = (e) => e.key === 'Escape' && onCloseRef.current();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    if (!values.title.trim() || busy) return;
    setBusy(true);
    const ok = await onSave(task.id, {
      title: values.title.trim(),
      notes: values.notes.trim(),
      subject: values.subject.trim(),
      dueDate: values.dueDate || null,
      priority: values.priority,
    });
    setBusy(false);
    if (ok) onClose();
  }

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form className="modal" role="dialog" aria-modal="true" aria-labelledby="edit-task-title" onSubmit={handleSubmit}>
        <div className="modal-head">
          <h2 id="edit-task-title">Edit task</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" />
          </button>
        </div>

        <label className="field">
          Title
          <input ref={titleRef} value={values.title} onChange={(e) => set('title')(e.target.value)} maxLength={100} required />
        </label>
        <label className="field">
          Notes
          <textarea
            value={values.notes}
            onChange={(e) => set('notes')(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="Optional details"
          />
        </label>
        <div className="field-row">
          <label className="field">
            Due date
            <input
              type="date"
              value={values.dueDate}
              min="2000-01-01"
              max="2100-12-31"
              onChange={(e) => set('dueDate')(e.target.value)}
            />
          </label>
          <label className="field">
            Subject
            <input
              value={values.subject}
              onChange={(e) => set('subject')(e.target.value)}
              maxLength={40}
              list="subject-options-edit"
              placeholder="e.g. SSE3308"
            />
            <datalist id="subject-options-edit">
              {subjects.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </label>
        </div>
        <div className="field">
          Priority
          <PriorityPicker value={values.priority} onChange={set('priority')} />
        </div>

        <div className="modal-actions">
          <button type="button" className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={!values.title.trim() || busy}>
            {busy ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
