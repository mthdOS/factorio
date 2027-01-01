use std::{sync::Arc, time::Duration};

use parade::{
    ActionError, Agent, Capability, RunRequest, Status, Streams, Swarm, Task, Worker, WorkerOptions,
};
use serde::{Deserialize, Serialize};

use crate::{Error, kernel_paths};

/// A build on a local model can take hours.
const STEP_TIMEOUT: Duration = Duration::from_secs(4 * 60 * 60);

#[derive(Clone, Debug, Serialize, Deserialize)]
pub struct BuildInput {
    pub task_id: String,
    pub goal: String,
    pub attempt: u32,
    /// Why the attempt before this one was turned down.
    pub feedback: Option<String>,
}

pub struct Tests {
    pub passed: bool,
    pub log: String,
}

pub struct Review {
    pub approved: bool,
    pub notes: String,
}

/// What the loop needs from boxes, models and git.
pub trait Steps: Send + Sync + 'static {
    /// Does the task in a fresh box and returns the commit. Safe to run again.
    fn build(&self, input: BuildInput) -> impl Future<Output = Result<String, Error>> + Send;
    /// Read from the runner's own clone, never from what the box reports.
    fn changed_paths(
        &self,
        commit: &str,
    ) -> impl Future<Output = Result<Vec<String>, Error>> + Send;
    fn test(&self, commit: &str) -> impl Future<Output = Result<Tests, Error>> + Send;
    fn review(
        &self,
        commit: &str,
        goal: &str,
    ) -> impl Future<Output = Result<Review, Error>> + Send;
    fn merge(&self, commit: &str) -> impl Future<Output = Result<(), Error>> + Send;
    fn is_merged(&self, commit: &str) -> impl Future<Output = Result<bool, Error>> + Send;
}

/// How a task ended.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, Deserialize)]
pub enum Ended {
    Merged { commit: String, attempts: u32 },
    SetAside { reasons: Vec<String> },
}

#[derive(Clone, Serialize, Deserialize)]
struct Goal {
    id: String,
    goal: String,
}

pub struct Runner {
    swarm: Swarm,
    agent: Agent<Goal, Ended>,
    worker: Worker,
    max_attempts: u32,
}

impl Runner {
    pub fn new<S: Steps>(
        streams: Streams,
        steps: Arc<S>,
        max_attempts: u32,
    ) -> Result<Self, Error> {
        let agent = task_agent(steps, max_attempts)?;
        let swarm = Swarm::builder(streams).agent(&agent).build()?;
        let options = WorkerOptions {
            step_timeout: STEP_TIMEOUT,
            ..WorkerOptions::default()
        };
        let worker = swarm.work(options)?;
        Ok(Self {
            swarm,
            agent,
            worker,
            max_attempts,
        })
    }

    /// Runs one task to its end. Starting the same id again resumes or returns it.
    pub async fn run(&self, id: &str, goal: &str) -> Result<Ended, Error> {
        let request = RunRequest {
            run_id: id.into(),
            input: Goal {
                id: id.into(),
                goal: goal.into(),
            },
            principal_id: "runner".into(),
            // A build, a check and a merge for each attempt.
            budget: f64::from(self.max_attempts * 3),
        };
        let run = self.swarm.start(&self.agent, request).await?;
        Ok(run.outcome().await?.result?)
    }

    pub async fn stop(self) {
        self.worker.stop().await;
    }
}

fn status_name(status: Status) -> String {
    format!("{status:?}").to_lowercase()
}

fn task_agent<S: Steps>(steps: Arc<S>, max_attempts: u32) -> Result<Agent<Goal, Ended>, Error> {
    let builder = steps.clone();
    let build = Capability::builder("box.build")
        .authorize(|_| async { true })
        .execute(move |input: BuildInput, _| {
            let steps = builder.clone();
            // A failed build leaves nothing behind but a box to delete, so it is not "unknown".
            async move { steps.build(input).await.map_err(ActionError::known) }
        })
        .recover_by_repeating()
        .build()?;

    let (merger, checker) = (steps.clone(), steps.clone());
    let merge = Capability::builder("git.merge")
        .authorize(|_| async { true })
        .execute(move |commit: String, _| {
            let steps = merger.clone();
            async move { Ok(steps.merge(&commit).await?) }
        })
        .recover(move |commit: String, _| {
            let steps = checker.clone();
            async move { Ok(steps.is_merged(&commit).await?.then_some(())) }
        })
        .build()?;

    Ok(Agent::new(
        "task",
        move |Goal { id, goal }: Goal, task: Task| {
            let (steps, build, merge) = (steps.clone(), build.clone(), merge.clone());
            async move {
                let mut reasons: Vec<String> = Vec::new();
                for attempt in 1..=max_attempts {
                    let input = BuildInput {
                        task_id: id.clone(),
                        goal: goal.clone(),
                        attempt,
                        feedback: reasons.last().cloned(),
                    };
                    let commit = match task.act(&build, input).await?.result {
                        Ok(commit) => commit,
                        Err(stopped) => {
                            reasons.push(format!("build {}", status_name(stopped.status)));
                            continue;
                        }
                    };
                    let check = || check(steps.as_ref(), &commit, &goal);
                    let rejected: Option<String> =
                        task.step(&format!("check {attempt}"), check).await?;
                    if let Some(reason) = rejected {
                        reasons.push(reason);
                        continue;
                    }
                    match task.act(&merge, commit.clone()).await?.result {
                        Ok(()) => {
                            return Ok(Ended::Merged {
                                commit,
                                attempts: attempt,
                            });
                        }
                        // Building again could merge the same work twice.
                        Err(stopped) => {
                            let status = status_name(stopped.status);
                            reasons.push(format!(
                                "merge of {commit} {status}: check it before retrying"
                            ));
                            break;
                        }
                    }
                }
                Ok(Ended::SetAside { reasons })
            }
        },
    ))
}

/// Why `commit` is turned down, if it is.
async fn check<S: Steps>(steps: &S, commit: &str, goal: &str) -> Result<Option<String>, Error> {
    // Before testing: a change to the kernel could alter what the tests mean.
    let changed = steps.changed_paths(commit).await?;
    let blocked = kernel_paths(&changed);
    if !blocked.is_empty() {
        return Ok(Some(format!("edits the kernel: {}", blocked.join(", "))));
    }
    let tests = steps.test(commit).await?;
    if !tests.passed {
        return Ok(Some(format!("tests failed: {}", tests.log)));
    }
    let review = steps.review(commit, goal).await?;
    Ok((!review.approved).then(|| format!("review rejected: {}", review.notes)))
}
