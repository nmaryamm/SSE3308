import { useState } from 'react';
import Icon from './Icon';
import { dueInfo } from '../utils/dates';
import { PRIORITY_LABELS } from '../utils/constants';

export default function TaskItem({ task, onToggle, onEdit, onDelete, confirmDelete = true }) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const priority = task.priority || 'medium';
  const due = dueInfo(task.due_date, task.completed);

  const run = async (fn) => {
    if (busy) return;
    setBusy(true);
    await fn();
    setBusy(false);
  };

  return (
    <li
      className={`task-row prio-${priority}${task.completed ? ' completed' : ''}${due?.tone === 'overdue' ? ' overdue' : ''}${
        busy ? ' busy' : ''
      }`}
    >
      <button
        type="button"
        className={`task-check ${priority}${task.completed ? ' checked' : ''}`}
        onClick={() => run(onToggle)}
        aria-label={`${task.completed ? 'Mark as not done' : 'Mark as done'}: ${task.title}`}
        aria-pressed={task.completed}
        title={task.completed ? 'Mark as not done' : 'Mark as done'}
      >
        <Icon name={task.completed ? 'tick' : 'book'} />
      </button>

      <div className="task-copy">
        {/* React escapes this text, so a title like <script> is shown, never run */}
        <p className="task-title">{task.title}</p>
        {task.notes && <p className="task-notes">{task.notes}</p>}
        <div className="task-chips">
          {due ? (
            <span className={`chip due ${due.tone}`}>
              <Icon name={due.tone === 'overdue' ? 'alert' : 'calendar'} />
              {due.label}
            </span>
          ) : (
            <span className="chip due none">
              <Icon name="calendar" />
              No due date
            </span>
          )}
          <span className={`chip prio ${priority}`}>
            <Icon name="flag" />
            {PRIORITY_LABELS[priority]}
          </span>
          {task.subject && (
            <span className="chip subject">
              <Icon name="tag" />
              {task.subject}
            </span>
          )}
        </div>
      </div>

      <div className="task-actions">
        {confirming ? (
          <div className="confirm" role="group" aria-label="Confirm delete">
            <span>Delete?</span>
            <button type="button" className="mini danger" onClick={() => run(onDelete)}>
              Yes
            </button>
            <button type="button" className="mini" onClick={() => setConfirming(false)}>
              No
            </button>
          </div>
        ) : (
          <>
            <button type="button" className={`done-btn${task.completed ? ' undo' : ''}`} onClick={() => run(onToggle)}>
              {task.completed ? (
                'Undo'
              ) : (
                <>
                  <Icon name="tick" /> Done
                </>
              )}
            </button>
            <button type="button" className="icon-btn" onClick={onEdit} aria-label={`Edit ${task.title}`} title="Edit">
              <Icon name="edit" />
            </button>
            <button
              type="button"
              className="icon-btn danger"
              onClick={() => (confirmDelete ? setConfirming(true) : run(onDelete))}
              aria-label={`Delete ${task.title}`}
              title="Delete"
            >
              <Icon name="trash" />
            </button>
          </>
        )}
      </div>
    </li>
  );
}
