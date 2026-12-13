import { useEffect, useMemo, useRef, useState } from "react";
import { createTask, deleteTask, getTasks, updateTask } from "../api/tasks";
import TaskItem from "../components/TaskItem";

export default function DashboardPage() {
  const [tasks, setTasks] = useState([]);
  const [view, setView] = useState("inbox");
  const [search, setSearch] = useState("");

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueAt, setDueAt] = useState("");
  const [composerOpen, setComposerOpen] = useState(false);

  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const titleInputRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    loadTasks();
  }, []);

  useEffect(() => {
    function onKeyDown(e) {
      const tag = document.activeElement?.tagName;
      const isTyping =
        tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";

      if (e.key === "Escape" && isTyping) {
        document.activeElement.blur();
        setComposerOpen(false);
        return;
      }

      if (isTyping) return;

      if (e.key === "c" || e.key === "n") {
        e.preventDefault();
        setComposerOpen(true);
        titleInputRef.current?.focus();
      } else if (e.key === "/") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  async function loadTasks() {
    try {
      setLoading(true);
      const data = await getTasks();
      setTasks(data);
      setError("");
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleCreate(e) {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      const created = await createTask({
        title: title.trim(),
        description: description.trim() || null,
        priority,
        due_at: dueAt ? new Date(dueAt).toISOString() : null,
      });
      setTasks((prev) => [created, ...prev]);
      setTitle("");
      setDescription("");
      setPriority("medium");
      setDueAt("");
      setComposerOpen(false);
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleToggle(task) {
    try {
      const updated = await updateTask(task.id, { completed: !task.completed });
      setTasks((prev) =>
        prev.map((t) => (t.id === updated.id ? updated : t))
      );
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleUpdate(id, payload) {
    try {
      const updated = await updateTask(id, payload);
      setTasks((prev) =>
        prev.map((t) => (t.id === updated.id ? updated : t))
      );
      setError("");
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    }
  }

  async function handleDelete(id) {
    try {
      await deleteTask(id);
      setTasks((prev) => prev.filter((t) => t.id !== id));
      setError("");
    } catch (err) {
      setError(err.message);
    }
  }

  const counts = useMemo(() => {
    const now = new Date();
    const endOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59
    );

    const active = tasks.filter((t) => !t.completed);
    return {
      inbox: active.length,
      today: active.filter((t) => t.due_at && new Date(t.due_at) <= endOfToday)
        .length,
      upcoming: active.filter((t) => t.due_at && new Date(t.due_at) > endOfToday)
        .length,
      high: active.filter((t) => t.priority === "high").length,
      completed: tasks.filter((t) => t.completed).length,
    };
  }, [tasks]);

  const visibleTasks = useMemo(() => {
    const now = new Date();
    const endOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate(),
      23,
      59,
      59
    );

    return tasks.filter((task) => {
      if (view === "inbox" && task.completed) return false;
      if (view === "today") {
        if (task.completed || !task.due_at) return false;
        if (new Date(task.due_at) > endOfToday) return false;
      }
      if (view === "upcoming") {
        if (task.completed || !task.due_at) return false;
        if (new Date(task.due_at) <= endOfToday) return false;
      }
      if (view === "high") {
        if (task.completed || task.priority !== "high") return false;
      }
      if (view === "completed" && !task.completed) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const inTitle = task.title.toLowerCase().includes(q);
        const inDesc = (task.description || "").toLowerCase().includes(q);
        if (!inTitle && !inDesc) return false;
      }
      return true;
    });
  }, [tasks, view, search]);

  const viewTitles = {
    inbox: "Inbox",
    today: "Today",
    upcoming: "Upcoming",
    high: "High Priority",
    completed: "Archive",
  };

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <span>TASKS</span>
          <span className="brand-date">{todayLabel}</span>
        </div>

        <nav className="nav-list">
          {[
            { id: "inbox", label: "Inbox", count: counts.inbox },
            { id: "today", label: "Today", count: counts.today },
            { id: "upcoming", label: "Upcoming", count: counts.upcoming },
            { id: "high", label: "Urgent", count: counts.high },
            { id: "completed", label: "Archive", count: counts.completed },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${view === item.id ? "active" : ""}`}
              onClick={() => setView(item.id)}
            >
              <span>{item.label}</span>
              <span className="nav-count">{item.count}</span>
            </button>
          ))}
        </nav>

        <div className="shortcuts-hint">
          <div>
            <kbd>C</kbd> New task
          </div>
          <div>
            <kbd>/</kbd> Search
          </div>
          <div>
            <kbd>ESC</kbd> Close
          </div>
        </div>
      </aside>

      <main className="workspace">
        <header className="workspace-header">
          <div className="header-title">
            <h1>{viewTitles[view]}</h1>
            <span className="header-count">{visibleTasks.length}</span>
          </div>

          <div className="search-wrap">
            <input
              ref={searchInputRef}
              type="search"
              className="search-input"
              placeholder="Search..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <kbd className="search-kbd">/</kbd>
          </div>
        </header>

        <form onSubmit={handleCreate} className="composer">
          <div className="composer-main">
            <span className="composer-prompt">+</span>
            <input
              ref={titleInputRef}
              type="text"
              placeholder="Add a task..."
              value={title}
              onFocus={() => setComposerOpen(true)}
              onChange={(e) => setTitle(e.target.value)}
              required
            />
            {title.trim() && (
              <button type="submit" className="add-btn">
                Save ↵
              </button>
            )}
          </div>

          {composerOpen && (
            <div className="composer-drawer">
              <input
                type="text"
                placeholder="Add notes..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
              <div className="composer-meta">
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                >
                  <option value="low">P3 · Low</option>
                  <option value="medium">P2 · Medium</option>
                  <option value="high">P1 · High</option>
                </select>
                <input
                  type="datetime-local"
                  value={dueAt}
                  onChange={(e) => setDueAt(e.target.value)}
                />
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => setComposerOpen(false)}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </form>

        {error && <div className="banner-error">{error}</div>}

        {loading ? (
          <div className="empty-state">Loading...</div>
        ) : visibleTasks.length === 0 ? (
          <div className="empty-state">Nothing here. Press C to add one.</div>
        ) : (
          <ul className="task-rows">
            {visibleTasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onToggle={handleToggle}
                onUpdate={handleUpdate}
                onDelete={handleDelete}
              />
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}