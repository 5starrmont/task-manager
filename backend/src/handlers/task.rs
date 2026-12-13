use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use chrono::Utc;
use uuid::Uuid;

use crate::{
    error::ApiError,
    models::task::{CreateTaskPayload, Task, UpdateTaskPayload},
    state::AppState,
};

fn validate_priority(priority: &str) -> Result<String, ApiError> {
    let normalized = priority.trim().to_lowercase();
    match normalized.as_str() {
        "low" | "medium" | "high" => Ok(normalized),
        _ => Err(ApiError::BadRequest(
            "Priority must be 'low', 'medium', or 'high'".into(),
        )),
    }
}

pub async fn list_tasks(State(state): State<AppState>) -> Result<Json<Vec<Task>>, ApiError> {
    let tasks = sqlx::query_as::<_, Task>(
        "SELECT id, title, description, priority, completed, due_at, created_at
         FROM tasks
         ORDER BY completed ASC, created_at DESC",
    )
    .fetch_all(&state.db)
    .await?;

    Ok(Json(tasks))
}

pub async fn create_task(
    State(state): State<AppState>,
    Json(payload): Json<CreateTaskPayload>,
) -> Result<(StatusCode, Json<Task>), ApiError> {
    if payload.title.trim().is_empty() {
        return Err(ApiError::BadRequest("Title cannot be empty".into()));
    }

    let priority = match payload.priority {
        Some(p) => validate_priority(&p)?,
        None => "medium".to_string(),
    };

    let id = Uuid::new_v4().to_string();
    let title = payload.title.trim().to_string();
    let description = payload
        .description
        .map(|d| d.trim().to_string())
        .filter(|d| !d.is_empty());
    let created_at = Utc::now();

    sqlx::query(
        "INSERT INTO tasks (id, title, description, priority, completed, due_at, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)",
    )
    .bind(&id)
    .bind(&title)
    .bind(&description)
    .bind(&priority)
    .bind(false)
    .bind(payload.due_at)
    .bind(created_at)
    .execute(&state.db)
    .await?;

    let task = Task {
        id,
        title,
        description,
        priority,
        completed: false,
        due_at: payload.due_at,
        created_at,
    };

    Ok((StatusCode::CREATED, Json(task)))
}

pub async fn get_task(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<Task>, ApiError> {
    let task = sqlx::query_as::<_, Task>(
        "SELECT id, title, description, priority, completed, due_at, created_at
         FROM tasks WHERE id = ?1",
    )
    .bind(id.to_string())
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| ApiError::NotFound(format!("Task with id {id} not found")))?;

    Ok(Json(task))
}

pub async fn update_task(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(payload): Json<UpdateTaskPayload>,
) -> Result<Json<Task>, ApiError> {
    let id_str = id.to_string();

    let mut task = sqlx::query_as::<_, Task>(
        "SELECT id, title, description, priority, completed, due_at, created_at
         FROM tasks WHERE id = ?1",
    )
    .bind(&id_str)
    .fetch_optional(&state.db)
    .await?
    .ok_or_else(|| ApiError::NotFound(format!("Task with id {id} not found")))?;

    if let Some(title) = payload.title {
        if title.trim().is_empty() {
            return Err(ApiError::BadRequest("Title cannot be empty".into()));
        }
        task.title = title.trim().to_string();
    }

    if let Some(description) = payload.description {
        let trimmed = description.trim().to_string();
        task.description = if trimmed.is_empty() {
            None
        } else {
            Some(trimmed)
        };
    }

    if let Some(priority) = payload.priority {
        task.priority = validate_priority(&priority)?;
    }

    if let Some(completed) = payload.completed {
        task.completed = completed;
    }

    if let Some(due_at) = payload.due_at {
        task.due_at = Some(due_at);
    }

    sqlx::query(
        "UPDATE tasks
         SET title = ?1, description = ?2, priority = ?3, completed = ?4, due_at = ?5
         WHERE id = ?6",
    )
    .bind(&task.title)
    .bind(&task.description)
    .bind(&task.priority)
    .bind(task.completed)
    .bind(task.due_at)
    .bind(&id_str)
    .execute(&state.db)
    .await?;

    Ok(Json(task))
}

pub async fn delete_task(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<StatusCode, ApiError> {
    let result = sqlx::query("DELETE FROM tasks WHERE id = ?1")
        .bind(id.to_string())
        .execute(&state.db)
        .await?;

    if result.rows_affected() == 0 {
        return Err(ApiError::NotFound(format!("Task with id {id} not found")));
    }

    Ok(StatusCode::NO_CONTENT)
}