use std::sync::{Arc, Mutex};

use parade::Streams;
use runner::{BuildInput, Ended, Error, Review, Runner, Steps, Tests};

/// Stand-ins for the boxes and models: attempt 1 builds commit "c1", attempt 2 "c2".
#[derive(Default)]
struct World {
    changed: Vec<String>,
    tests_fail: bool,
    reviewer_rejects_once: bool,
    first_build_crashes: bool,
    merge_crashes: bool,
    merged: Mutex<Vec<String>>,
    tested: Mutex<Vec<String>>,
    feedback: Mutex<Vec<Option<String>>>,
    reviews: Mutex<u32>,
}

impl Steps for World {
    async fn build(&self, input: BuildInput) -> Result<String, Error> {
        self.feedback.lock().unwrap().push(input.feedback);
        if self.first_build_crashes && input.attempt == 1 {
            return Err("model unavailable".into());
        }
        Ok(format!("c{}", input.attempt))
    }

    async fn changed_paths(&self, _commit: &str) -> Result<Vec<String>, Error> {
        Ok(self.changed.clone())
    }

    async fn test(&self, commit: &str) -> Result<Tests, Error> {
        self.tested.lock().unwrap().push(commit.into());
        let log = if self.tests_fail { "expected 2" } else { "" };
        Ok(Tests {
            passed: !self.tests_fail,
            log: log.into(),
        })
    }

    async fn review(&self, _commit: &str, _goal: &str) -> Result<Review, Error> {
        let mut reviews = self.reviews.lock().unwrap();
        *reviews += 1;
        let approved = !(self.reviewer_rejects_once && *reviews == 1);
        Ok(Review {
            approved,
            notes: "misses the goal".into(),
        })
    }

    async fn merge(&self, commit: &str) -> Result<(), Error> {
        if self.merge_crashes {
            return Err("connection lost".into());
        }
        self.merged.lock().unwrap().push(commit.into());
        Ok(())
    }

    async fn is_merged(&self, commit: &str) -> Result<bool, Error> {
        Ok(self
            .merged
            .lock()
            .unwrap()
            .iter()
            .any(|merged| merged == commit))
    }
}

async fn run(world: World) -> (Ended, Arc<World>) {
    let world = Arc::new(world);
    let runner = Runner::new(Streams::memory(), world.clone(), 2).unwrap();
    let ended = runner.run("task-1", "add a thing").await.unwrap();
    runner.stop().await;
    (ended, world)
}

fn merged(commit: &str, attempts: u32) -> Ended {
    Ended::Merged {
        commit: commit.into(),
        attempts,
    }
}

fn set_aside(reasons: &[&str]) -> Ended {
    Ended::SetAside {
        reasons: reasons.iter().map(|reason| reason.to_string()).collect(),
    }
}

#[tokio::test]
async fn merges_a_change_that_passes_tests_and_review() {
    let (ended, world) = run(World::default()).await;
    assert_eq!(ended, merged("c1", 1));
    assert_eq!(*world.merged.lock().unwrap(), ["c1"]);
}

#[tokio::test]
async fn never_merges_a_change_that_fails_tests_and_sets_the_task_aside() {
    let (ended, world) = run(World {
        tests_fail: true,
        ..World::default()
    })
    .await;
    assert_eq!(
        ended,
        set_aside(&["tests failed: expected 2", "tests failed: expected 2"])
    );
    assert!(world.merged.lock().unwrap().is_empty());
    assert_eq!(
        *world.feedback.lock().unwrap(),
        [None, Some("tests failed: expected 2".to_string())]
    );
}

#[tokio::test]
async fn does_not_test_or_merge_a_change_that_edits_the_kernel() {
    let changed = vec!["kernel/evals/a.rs".to_string()];
    let (ended, world) = run(World {
        changed,
        ..World::default()
    })
    .await;
    assert!(matches!(ended, Ended::SetAside { .. }));
    assert!(world.tested.lock().unwrap().is_empty());
    assert!(world.merged.lock().unwrap().is_empty());
}

#[tokio::test]
async fn tries_again_when_the_reviewer_rejects() {
    let (ended, world) = run(World {
        reviewer_rejects_once: true,
        ..World::default()
    })
    .await;
    assert_eq!(ended, merged("c2", 2));
    assert_eq!(
        *world.feedback.lock().unwrap(),
        [None, Some("review rejected: misses the goal".to_string())]
    );
}

#[tokio::test]
async fn counts_a_crashed_build_as_a_failed_attempt() {
    let (ended, _) = run(World {
        first_build_crashes: true,
        ..World::default()
    })
    .await;
    assert_eq!(ended, merged("c2", 2));
}

#[tokio::test]
async fn stops_without_building_again_when_a_merge_may_or_may_not_have_happened() {
    let (ended, world) = run(World {
        merge_crashes: true,
        ..World::default()
    })
    .await;
    assert_eq!(
        ended,
        set_aside(&["merge of c1 unknown: check it before retrying"])
    );
    assert_eq!(*world.tested.lock().unwrap(), ["c1"]);
}
