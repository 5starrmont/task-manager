use axum::{
    extract::{Path, State},
    http::StatusCode,
    Json,
};
use uuid::Uuid;

use crate::{
    error::ApiError,
    models::task::{CreateTaskPayload, Task, UpdateTaskPayload},
    state::AppState,
};

pub async fn list_tasks(State(state): State<AppState>) -> Json<Vec<Task>> {
    let tasks = state.tasks.read().await;
    let task_list: Vec<Task> = tasks.values().cloned().collect();
    Json(task_list)
}

pub async fn create_task(
    State(state): State<AppState>,
    Json(payload): Json<CreateTaskPayload>,
) -> Result<(StatusCode, Json<Task>), ApiError> {
    if payload.title.trim().is_empty() {
        return Err(ApiError::BadRequest("Title cannot be empty".into()));
    }

    let task = Task {
        id: Uuid::new_v4(),
        title: payload.title.trim().to_string(),
        description: payload.description,
        completed: false,
    };

    let mut tasks = state.tasks.write().await;
    tasks.insert(task.id, task.clone());

    Ok((StatusCode::CREATED, Json(task)))
}

pub async fn get_task(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<Task>, ApiError> {
    let tasks = state.tasks.read().await;
    tasks
        .get(&id)
        .cloned()
        .map(Json)
        .ok_or_else(|| ApiError::NotFound(format!("Task with id {id} not found")))
}

pub async fn update_task(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
    Json(payload): Json<UpdateTaskPayload>,
) -> Result<Json<Task>, ApiError> {
    let mut tasks = state.tasks.write().await;
    let task = tasks
        .get_mut(&id)
        .ok_or_else(|| ApiError::NotFound(format!("Task with id {id} not found")))?;

    if let Some(title) = payload.title {
        if title.trim().is_empty() {
            return Err(ApiError::BadRequest("Title cannot be empty".into()));
        }
        task.title = title.trim().to_string();
    }

    if let Some(description) = payload.description {
        task.description = Some(description);
    }

    if let Some(completed) = payload.completed {
        task.completed = completed;
    }

    Ok(Json(task.clone()))
}

pub async fn delete_task(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<StatusCode, ApiError> {
    let mut tasks = state.tasks.write().await;
    tasks
        .remove(&id)
        .map(|_| StatusCode::NO_CONTENT)
        .ok_or_else(|| ApiError::NotFound(format!("Task with id {id} not found")))
}