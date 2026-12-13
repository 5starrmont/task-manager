use std::collections::HashMap;
use std::sync::Arc;
use tokio::sync::RwLock;
use uuid::Uuid;

use crate::models::task::Task;

pub type TaskStore = Arc<RwLock<HashMap<Uuid, Task>>>;

#[derive(Clone, Default)]
pub struct AppState {
    pub tasks: TaskStore,
}