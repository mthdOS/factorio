use std::{fs, path::Path, process::Command};

use runner::{git_changed_paths, kernel_paths};

fn git(dir: &Path, args: &[&str]) -> String {
    let out = Command::new("git")
        .arg("-C")
        .arg(dir)
        .args(args)
        .output()
        .unwrap();
    assert!(
        out.status.success(),
        "git {args:?}: {}",
        String::from_utf8_lossy(&out.stderr)
    );
    String::from_utf8(out.stdout).unwrap().trim().to_string()
}

fn commit(dir: &Path, files: &[(&str, &str)]) -> String {
    for (name, text) in files {
        fs::create_dir_all(dir.join(name).parent().unwrap()).unwrap();
        fs::write(dir.join(name), text).unwrap();
    }
    git(dir, &["add", "-A"]);
    git(dir, &["commit", "-qm", "change"]);
    git(dir, &["rev-parse", "HEAD"])
}

fn repo(files: &[(&str, &str)]) -> (tempfile::TempDir, String) {
    let dir = tempfile::tempdir().unwrap();
    git(dir.path(), &["init", "-q"]);
    git(dir.path(), &["config", "user.email", "test@example.com"]);
    git(dir.path(), &["config", "user.name", "test"]);
    git(dir.path(), &["config", "commit.gpgsign", "false"]);
    let base = commit(dir.path(), files);
    (dir, base)
}

#[tokio::test]
async fn reports_a_file_moved_out_of_kernel_as_a_change_to_it() {
    let (dir, base) = repo(&[("kernel/evals/a.rs", "ok\n"), ("apps/web.ts", "1\n")]);
    git(dir.path(), &["mv", "kernel/evals/a.rs", "apps/a.rs"]);
    let head = commit(dir.path(), &[]);
    let changed = git_changed_paths(dir.path(), &base, &head).await.unwrap();
    assert_eq!(kernel_paths(&changed), ["kernel/evals/a.rs"]);
}

#[tokio::test]
async fn fails_rather_than_reporting_no_changes_when_git_cannot_compare() {
    let (dir, base) = repo(&[("a.ts", "1\n")]);
    assert!(
        git_changed_paths(dir.path(), &base, "0123456789")
            .await
            .is_err()
    );
}

#[test]
fn allows_changes_outside_kernel() {
    let paths = [
        "apps/kernel.ts".to_string(),
        "packages/harness/kernel/x.ts".to_string(),
    ];
    assert!(kernel_paths(&paths).is_empty());
}

#[test]
fn catches_kernel_replaced_by_a_file_or_written_in_another_case() {
    let paths = ["kernel".to_string(), "Kernel/runner/x.rs".to_string()];
    assert_eq!(kernel_paths(&paths), ["kernel", "Kernel/runner/x.rs"]);
}
