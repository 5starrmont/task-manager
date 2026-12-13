use axum::{routing::get, Router};

use crate::{
    handlers::task::{create_task, delete_task, get_task, list_tasks, update_task},
    state::AppState,
};

pub fn task_routes() -> Router<AppState> {
    Router::new()
        .route("/tasks", get(list_tasks).post(create_task))
        .route(
            "/tasks/{id}",
            get(get_task).patch(update_task).delete(delete_task),
        )
}