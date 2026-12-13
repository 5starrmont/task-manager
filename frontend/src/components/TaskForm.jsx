import { useState } from "react";

export default function TaskForm({ onCreate }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueAt, setDueAt] = useState("");

  async function handleSubmit(e) {
    e.preventDefault();
    if (!title.trim()) return;

    const ok = await onCreate({
      title: title.trim(),
      description: description.trim() || null,
      priority,
      due_at: dueAt ? new Date(dueAt).toISOString() : null,
    });

    if (ok) {
      setTitle("");
      setDescription("");
      setPriority("medium");
      setDueAt("");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="task-form">
      <div className="form-row">
        <input
          type="text"
          placeholder="What needs to be done?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          required
        />
      </div>
      <div className="form-row">
        <input
          type="text"
          placeholder="Notes or details (optional)..."
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <div className="form-controls">
        <label className="control-group">
          <span>Priority</span>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        </label>

        <label className="control-group">
          <span>Due Date & Time</span>
          <input
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
          />
        </label>

        <button type="submit" className="primary-btn">
          + Create Task
        </button>
      </div>
    </form>
  );
}
