mod error;
mod handlers;
mod models;
mod routes;
mod state;

use axum::{routing::get, Json, Router};
use serde_json::{json, Value};
use tokio::net::TcpListener;
use tower_http::cors::{Any, CorsLayer};

use crate::{routes::task::task_routes, state::AppState};

async fn health_check() -> Json<Value> {
    Json(json!({ "status": "ok" }))
}

#[tokio::main]
async fn main() {
    let state = AppState::default();

    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let app = Router::new()
        .route("/health", get(health_check))
        .nest("/api", task_routes())
        .layer(cors)
        .with_state(state);

    let addr = "127.0.0.1:8000";
    let listener = TcpListener::bind(addr)
        .await
        .expect("Failed to bind TCP listener");

    println!("Server running on http://{addr}");
    axum::serve(listener, app)
        .await
        .expect("Server crashed");
}