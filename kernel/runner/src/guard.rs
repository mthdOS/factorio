use std::path::Path;

use tokio::process::Command;

use crate::Error;

/// The paths `commit` changes since it left `base`. A rename counts as a delete and an add.
pub async fn git_changed_paths(
    repo: &Path,
    base: &str,
    commit: &str,
) -> Result<Vec<String>, Error> {
    let out = Command::new("git")
        .arg("-C")
        .arg(repo)
        .args(["diff", "--name-only", "--no-renames", "-z"])
        .arg(format!("{base}...{commit}"))
        .output()
        .await?;
    // An empty answer from a failed diff would let a change to the kernel through.
    if !out.status.success() {
        let why = String::from_utf8_lossy(&out.stderr);
        return Err(format!("git could not compare {commit}: {}", why.trim()).into());
    }
    let paths = out
        .stdout
        .split(|byte| *byte == 0)
        .filter(|path| !path.is_empty());
    Ok(paths
        .map(|path| String::from_utf8_lossy(path).into_owned())
        .collect())
}

/// The changed paths the loop may not touch. Case is ignored, as some disks ignore it.
pub fn kernel_paths(paths: &[String]) -> Vec<&str> {
    let in_kernel = |path: &&str| {
        let top = path.split('/').next().unwrap_or_default();
        top.eq_ignore_ascii_case("kernel")
    };
    paths.iter().map(String::as_str).filter(in_kernel).collect()
}
