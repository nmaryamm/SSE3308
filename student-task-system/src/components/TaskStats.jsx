const ring = (r, percent) => {
  const c = 2 * Math.PI * r;
  return { strokeDasharray: c, strokeDashoffset: c - (c * Math.min(percent, 100)) / 100 };
};

/** "Task Statistic" card with three rings: completed, this week, overdue. */
export default function TaskStats({ stats }) {
  const overdueRate = stats.pending ? Math.round((stats.overdue / stats.pending) * 100) : 0;

  return (
    <section className="card panel progress-card" aria-labelledby="stat-heading">
      <div className="panel-head">
        <h2 id="stat-heading">Task Statistic</h2>
        <span className="pill active static">This week</span>
      </div>

      <div className="legend">
        <div>
          <strong>{stats.rate}%</strong>
          <span>
            <i className="dot pink" />
            Completed
          </span>
        </div>
        <div>
          <strong>{stats.weekRate}%</strong>
          <span>
            <i className="dot blue" />
            This week
          </span>
        </div>
        <div>
          <strong>{stats.overdue}</strong>
          <span>
            <i className="dot red" />
            Overdue
          </span>
        </div>
      </div>

      <div
        className="rings"
        role="img"
        aria-label={`${stats.rate}% of all tasks completed, ${stats.weekRate}% of this week's tasks done, ${stats.overdue} overdue`}
      >
        <svg viewBox="0 0 200 200">
          <circle className="ring-track" cx="100" cy="100" r="84" />
          <circle className="ring pink" cx="100" cy="100" r="84" style={ring(84, stats.rate)} />
          <circle className="ring-track" cx="100" cy="100" r="64" />
          <circle className="ring blue" cx="100" cy="100" r="64" style={ring(64, stats.weekRate)} />
          <circle className="ring-track" cx="100" cy="100" r="44" />
          <circle className="ring red" cx="100" cy="100" r="44" style={ring(44, overdueRate)} />
        </svg>
        <p className="rings-center">
          <strong>{stats.rate}%</strong>
        </p>
      </div>

      <p className="rings-caption">
        {stats.total === 0
          ? 'Add your first task to start building momentum.'
          : stats.doneThisWeek + stats.dueThisWeek === 0
            ? 'No tasks this week. Plan ahead in Tasks.'
            : `This week: ${stats.doneThisWeek} done, ${stats.dueThisWeek} still to do.`}
      </p>
    </section>
  );
}
