import { useMemo, useState } from 'react';
import Icon from '../components/Icon';
import TaskForm from '../components/TaskForm';
import TaskItem from '../components/TaskItem';
import { GROUPS, SORTERS, SORT_LABELS, dueGroup, matchesSearch } from '../utils/tasks';

const TABS = [
  { id: 'all', label: 'All' },
  { id: 'todo', label: 'To do' },
  { id: 'completed', label: 'Completed' },
];

const EMPTY = {
  all: { title: 'A fresh start', text: 'Add your first task above and make today count.' },
  todo: { title: 'Nothing left to do', text: 'Every task is finished. Add a new one with a due date to plan ahead.' },
  completed: { title: 'Nothing completed yet', text: 'Tick off a task and it will show up here.' },
  filtered: { title: 'No matching tasks', text: 'Try another search, subject or priority filter.' },
};

/** Tasks page: tabs, filters, add form and the task list. */
export default function Tasks({
  tasks,
  stats,
  subjects,
  loading,
  settings,
  actions,
  addInputRef,
  tab,
  setTab,
  search,
  setSearch,
  subjectFilter,
  setSubjectFilter,
}) {
  const [priority, setPriority] = useState('all');
  const [sort, setSort] = useState(settings.defaultSort);
  const q = search.trim().toLowerCase();
  const filtersOn = !!(q || subjectFilter || priority !== 'all');

  const visible = useMemo(
    () =>
      tasks
        .filter((t) => (tab === 'todo' ? !t.completed : tab === 'completed' ? t.completed : settings.showCompleted || !t.completed))
        .filter((t) => priority === 'all' || (t.priority || 'medium') === priority)
        .filter((t) => !subjectFilter || t.subject === subjectFilter)
        .filter((t) => matchesSearch(t, q))
        .sort(tab === 'todo' ? SORTERS.due : SORTERS[sort]),
    [tasks, tab, priority, subjectFilter, q, sort, settings.showCompleted],
  );

  const groups =
    tab === 'todo'
      ? GROUPS.map((g) => ({ ...g, tasks: visible.filter((t) => dueGroup(t) === g.key) })).filter((g) => g.tasks.length)
      : [];
  const counts = { all: stats.total, todo: stats.pending, completed: stats.completed };
  const clearFilters = () => {
    setSearch('');
    setSubjectFilter('');
    setPriority('all');
  };
  const empty = filtersOn ? EMPTY.filtered : EMPTY[tab];

  const renderTask = (t) => (
    <TaskItem
      key={t.id}
      task={t}
      confirmDelete={settings.confirmDelete}
      onToggle={() => actions.toggleTask(t)}
      onEdit={() => actions.editTask(t)}
      onDelete={() => actions.deleteTask(t)}
    />
  );

  return (
    <section className="card panel tasks-page" aria-label="Tasks">
      <div className="tabs" role="tablist" aria-label="Task lists">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`tab${tab === t.id ? ' active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
            <span className="tab-count">{counts[t.id]}</span>
          </button>
        ))}
      </div>

      <div className="toolbar">
        <div className="pills" role="group" aria-label="Filter by priority">
          {['all', 'high', 'medium', 'low'].map((p) => (
            <button
              key={p}
              type="button"
              className={`pill${priority === p ? ' active' : ''}${p === 'all' ? '' : ` p-${p}`}`}
              aria-pressed={priority === p}
              onClick={() => setPriority(p)}
            >
              {p === 'all' ? 'All priorities' : p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
        <div className="toolbar-right">
          <label className="sort-select">
            <Icon name="tag" />
            <select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)} aria-label="Filter by subject">
              <option value="">All subjects</option>
              {subjects.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          {tab !== 'todo' && (
            <label className="sort-select">
              <Icon name="sort" />
              <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort tasks">
                {Object.entries(SORT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {filtersOn && (
        <div className="active-filters">
          {q && <span className="filter-tag">Search: “{search.trim()}”</span>}
          {subjectFilter && <span className="filter-tag">Subject: {subjectFilter}</span>}
          {priority !== 'all' && <span className="filter-tag">Priority: {priority}</span>}
          <button type="button" className="link-btn" onClick={clearFilters}>
            Clear filters
          </button>
        </div>
      )}

      {tab !== 'completed' && (
        <TaskForm
          onAdd={actions.addTask}
          subjects={subjects.map((s) => s.name)}
          inputRef={addInputRef}
          defaultPriority={settings.defaultPriority}
          defaultDue={settings.defaultDue}
        />
      )}

      {loading ? (
        <div className="skeleton-list" role="status" aria-label="Loading your tasks">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton-row" />
          ))}
        </div>
      ) : visible.length && tab === 'todo' ? (
        <div className="task-groups">
          {groups.map((g) => (
            <section key={g.key} className={`task-group ${g.key}`} aria-label={g.title}>
              <h3 className="group-title">
                {g.title}
                <span>{g.tasks.length}</span>
              </h3>
              <ul className="task-list">{g.tasks.map(renderTask)}</ul>
            </section>
          ))}
        </div>
      ) : visible.length ? (
        <ul className="task-list">{visible.map(renderTask)}</ul>
      ) : (
        <div className="empty-state">
          <span className="empty-icon" aria-hidden="true">
            <Icon name={filtersOn ? 'search' : 'inbox'} />
          </span>
          <h3>{empty.title}</h3>
          <p>{empty.text}</p>
          {filtersOn && (
            <button type="button" className="btn-secondary" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>
      )}

      {tab === 'all' && !settings.showCompleted && stats.completed > 0 && (
        <p className="hint">
          {stats.completed} completed task{stats.completed === 1 ? ' is' : 's are'} hidden. Change this in Settings.
        </p>
      )}
    </section>
  );
}
