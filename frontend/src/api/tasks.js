const API_URL = "http://127.0.0.1:8000/api/tasks";

async function parseResponse(res, fallbackError) {
  if (res.status === 204) return null;
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || fallbackError);
  }
  return data;
}

export async function getTasks() {
  const res = await fetch(API_URL);
  return parseResponse(res, "Failed to fetch tasks");
}

export async function createTask(payload) {
  const res = await fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseResponse(res, "Failed to create task");
}

export async function updateTask(id, payload) {
  const res = await fetch(`${API_URL}/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseResponse(res, "Failed to update task");
}

export async function deleteTask(id) {
  const res = await fetch(`${API_URL}/${id}`, {
    method: "DELETE",
  });
  return parseResponse(res, "Failed to delete task");
}