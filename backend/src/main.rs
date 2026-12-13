mod error;
mod handlers;
mod models;
mod routes;
mod state;

use axum::{routing::get, Json, Router};
use serde_json::{json, Value};
use sqlx::sqlite::SqlitePoolOptions;
use tokio::net::TcpListener;
use tower_http::cors::{Any, CorsLayer};

use crate::{routes::task::task_routes, state::AppState};

async fn health_check() -> Json<Value> {
    Json(json!({ "status": "ok" }))
}

#[tokio::main]
async fn main() {
    let database_url = std::env::var("DATABASE_URL")
        .unwrap_or_else(|_| "sqlite:tasks.db?mode=rwc".to_string());

    let db = SqlitePoolOptions::new()
        .max_connections(5)
        .connect(&database_url)
        .await
        .expect("Failed to connect to SQLite database");

    sqlx::migrate!("./migrations")
        .run(&db)
        .await
        .expect("Failed to run database migrations");

    let state = AppState { db };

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

    println!("SQLite connected & migrations applied");
    println!("Server running on http://{addr}");
    axum::serve(listener, app)
        .await
        .expect("Server crashed");
}