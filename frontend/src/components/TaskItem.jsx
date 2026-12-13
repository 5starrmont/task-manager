import { useState } from "react";

function formatDateTime(isoString) {
  if (!isoString) return null;
  return new Date(isoString).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toLocalInputString(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

export default function TaskItem({ task, onToggle, onUpdate, onDelete }) {
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState({
    title: task.title,
    description: task.description || "",
    priority: task.priority,
    dueAt: toLocalInputString(task.due_at),
  });

  const isOverdue =
    !task.completed && task.due_at && new Date(task.due_at) < new Date();

  function startEditing() {
    setEditForm({
      title: task.title,
      description: task.description || "",
      priority: task.priority,
      dueAt: toLocalInputString(task.due_at),
    });
    setIsEditing(true);
  }

  async function handleSave() {
    if (!editForm.title.trim()) return;
    const ok = await onUpdate(task.id, {
      title: editForm.title.trim(),
      description: editForm.description.trim(),
      priority: editForm.priority,
      due_at: editForm.dueAt ? new Date(editForm.dueAt).toISOString() : null,
    });
    if (ok) setIsEditing(false);
  }

  if (isEditing) {
    return (
      <li className="task-item editing">
        <div className="edit-grid">
          <input
            type="text"
            value={editForm.title}
            onChange={(e) =>
              setEditForm({ ...editForm, title: e.target.value })
            }
          />
          <input
            type="text"
            placeholder="Description..."
            value={editForm.description}
            onChange={(e) =>
              setEditForm({ ...editForm, description: e.target.value })
            }
          />
          <div className="edit-row">
            <select
              value={editForm.priority}
              onChange={(e) =>
                setEditForm({ ...editForm, priority: e.target.value })
              }
            >
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </select>
            <input
              type="datetime-local"
              value={editForm.dueAt}
              onChange={(e) =>
                setEditForm({ ...editForm, dueAt: e.target.value })
              }
            />
            <button type="button" className="save-btn" onClick={handleSave}>
              Save
            </button>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => setIsEditing(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      </li>
    );
  }

  return (
    <li
      className={`task-item ${task.completed ? "done" : ""} ${
        isOverdue ? "overdue" : ""
      }`}
    >
      <div className="task-info" onClick={() => onToggle(task)}>
        <input
          type="checkbox"
          checked={task.completed}
          onChange={() => {}}
        />
        <div className="task-body">
          <div className="task-top">
            <strong>{task.title}</strong>
            <span className={`pill priority-${task.priority}`}>
              {task.priority}
            </span>
            {isOverdue && <span className="pill overdue-pill">Overdue</span>}
          </div>
          {task.description && (
            <p className="task-desc">{task.description}</p>
          )}
          <div className="task-meta">
            <span>Created {formatDateTime(task.created_at)}</span>
            {task.due_at && <span>• Due {formatDateTime(task.due_at)}</span>}
          </div>
        </div>
      </div>

      <div className="task-actions">
        <button type="button" className="ghost-btn" onClick={startEditing}>
          Edit
        </button>
        <button
          type="button"
          className="delete-btn"
          onClick={() => onDelete(task.id)}
        >
          Delete
        </button>
      </div>
    </li>
  );
}
