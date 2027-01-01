//! The agent loop. It runs and grades the agent, so a change under `kernel/` is rejected.

mod guard;
mod task_loop;

pub use guard::{git_changed_paths, kernel_paths};
pub use task_loop::{BuildInput, Ended, Review, Runner, Steps, Tests};

pub type Error = parade::Error;
