export default function StatsBar({ tasks }) {
  const now = new Date();
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const active = total - completed;
  const overdue = tasks.filter(
    (t) => !t.completed && t.due_at && new Date(t.due_at) < now
  ).length;

  return (
    <section className="stats-grid">
      <div className="stat-card">
        <span className="stat-label">Total</span>
        <strong className="stat-value">{total}</strong>
      </div>
      <div className="stat-card">
        <span className="stat-label">Active</span>
        <strong className="stat-value accent">{active}</strong>
      </div>
      <div className="stat-card">
        <span className="stat-label">Completed</span>
        <strong className="stat-value success">{completed}</strong>
      </div>
      <div className="stat-card">
        <span className="stat-label">Overdue</span>
        <strong className="stat-value danger">{overdue}</strong>
      </div>
    </section>
  );
}
