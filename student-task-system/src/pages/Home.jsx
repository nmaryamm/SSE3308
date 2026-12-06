import Icon from '../components/Icon';
import TaskForm from '../components/TaskForm';
import TaskItem from '../components/TaskItem';
import TaskStats from '../components/TaskStats';
import { daysUntil } from '../utils/dates';
import { GROUPS, SORTERS, dueGroup } from '../utils/tasks';
import { SUBJECT_COLORS } from '../utils/constants';

/** Dashboard page (overview). */
export default function Home({ tasks, stats, subjects, loading, settings, actions, addInputRef, openTasks }) {
  const dueSoon = tasks
    .filter((t) => !t.completed && t.due_date && daysUntil(t.due_date) <= 7)
    .sort(SORTERS.due);
  const groups = GROUPS.filter((g) => ['overdue', 'today', 'tomorrow', 'week'].includes(g.key))
    .map((g) => ({ ...g, tasks: dueSoon.filter((t) => dueGroup(t) === g.key) }))
    .filter((g) => g.tasks.length);

  return (
    <div className="content">
      <div className="content-main">
        <section className="highlights" aria-label="Task summary">
          <button type="button" className="card highlight featured" onClick={() => openTasks('all')}>
            <span className="tile">
              <Icon name="book" />
            </span>
            <span className="highlight-text">
              <span className="highlight-title">Total Tasks</span>
              <span className="highlight-sub">
                {stats.total} {stats.total === 1 ? 'Task' : 'Tasks'}
              </span>
            </span>
          </button>
          <button type="button" className="card highlight" onClick={() => openTasks('todo')}>
            <span className="tile pink">
              <Icon name="clock" />
            </span>
            <span className="highlight-text">
              <span className="highlight-title">To do</span>
              <span className="highlight-sub">
                {stats.pending} Pending
                {stats.overdue > 0 ? (
                  <b className="overdue"> · {stats.overdue} late</b>
                ) : (
                  stats.dueToday > 0 && <b className="today"> · {stats.dueToday} today</b>
                )}
              </span>
            </span>
          </button>
          <button type="button" className="card highlight" onClick={() => openTasks('completed')}>
            <span className="tile pink">
              <Icon name="check" />
            </span>
            <span className="highlight-text">
              <span className="highlight-title">Completed</span>
              <span className="highlight-sub">{stats.completed} Done</span>
            </span>
          </button>
        </section>

        <section className="card panel" aria-labelledby="quick-add-heading">
          <div className="panel-head">
            <h2 id="quick-add-heading">
              <Icon name="plus" /> Quick add
            </h2>
          </div>
          <TaskForm
            onAdd={actions.addTask}
            subjects={subjects.map((s) => s.name)}
            inputRef={addInputRef}
            defaultPriority={settings.defaultPriority}
            defaultDue={settings.defaultDue}
          />
        </section>

        <section className="card panel" aria-labelledby="due-soon-heading">
          <div className="panel-head">
            <h2 id="due-soon-heading">
              <Icon name="calendar" /> Due soon <span className="count-pill">{dueSoon.length}</span>
            </h2>
            <span className="muted small due-soon-note">Overdue + next 7 days</span>
            <button type="button" className="link-btn" onClick={() => openTasks('todo')}>
              View all tasks
            </button>
          </div>
          {loading ? (
            <div className="skeleton-list" role="status" aria-label="Loading your tasks">
              {[0, 1].map((i) => (
                <div key={i} className="skeleton-row" />
              ))}
            </div>
          ) : dueSoon.length ? (
            <div className="task-groups flush">
              {groups.map((g) => (
                <section key={g.key} className={`task-group ${g.key}`} aria-label={g.title}>
                  <h3 className="group-title">
                    {g.title}
                    <span>{g.tasks.length}</span>
                  </h3>
                  <ul className="task-list">
                    {g.tasks.map((t) => (
                      <TaskItem
                        key={t.id}
                        task={t}
                        confirmDelete={settings.confirmDelete}
                        onToggle={() => actions.toggleTask(t)}
                        onEdit={() => actions.editTask(t)}
                        onDelete={() => actions.deleteTask(t)}
                      />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          ) : (
            <div className="empty-state small-empty">
              <span className="empty-icon" aria-hidden="true">
                <Icon name="sun" />
              </span>
              <h3>Nothing due this week</h3>
              <p>Overdue tasks and anything due in the next 7 days will appear here.</p>
            </div>
          )}
        </section>
      </div>

      <aside className="content-side">
        <TaskStats stats={stats} />
        <section className="card panel" aria-labelledby="subjects-heading">
          <div className="panel-head">
            <h2 id="subjects-heading">Subjects</h2>
          </div>
          {subjects.length ? (
            <ul className="subject-list">
              {subjects.map((s, i) => {
                const color = SUBJECT_COLORS[i % SUBJECT_COLORS.length];
                return (
                  <li key={s.name}>
                    <button type="button" onClick={() => openTasks('all', s.name)} title={`Show ${s.name} tasks`}>
                      <span className="subject-row">
                        <span className="subject-name">
                          <i className={`dot ${color}`} />
                          {s.name}
                        </span>
                        <span className="subject-count">
                          {s.done}/{s.total}
                        </span>
                      </span>
                      <span className="subject-bar">
                        <span className={color} style={{ width: `${Math.round((s.done / s.total) * 100)}%` }} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted small">Give your tasks a subject (e.g. SSE3308) to track progress per course.</p>
          )}
        </section>
      </aside>
    </div>
  );
}
