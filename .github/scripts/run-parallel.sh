#!/usr/bin/env bash
# Usage: run-parallel.sh <name> <command> [<name> <command>]...
# Runs the commands at the same time, prints each one's output when it ends, and
# fails if any of them fails.
set -uo pipefail

logs=$(mktemp -d)
declare -A names
while (($# >= 2)); do
  name=$1 command=$2
  shift 2
  bash -eo pipefail -c "$command" > "$logs/$name" 2>&1 < /dev/null &
  names[$!]=$name
done

failed=() summary=()
while ((${#names[@]} > 0)); do
  status=0
  wait -n -p pid "${!names[@]}" || status=$?
  name=${names[$pid]}
  unset "names[$pid]"
  summary+=("$(printf '%4ss  exit %-3s  %s' "$SECONDS" "$status" "$name")")
  if ((status == 0)); then
    echo "::group::$name: passed after ${SECONDS}s"
    cat "$logs/$name"
    echo "::endgroup::"
  else
    echo "$name: failed with exit code $status after ${SECONDS}s"
    cat "$logs/$name"
    failed+=("$name")
  fi
done

printf '%s\n' "" "Finished after:" "${summary[@]}"
if ((${#failed[@]} > 0)); then
  printf '::error::Failed: %s\n' "${failed[@]}"
  exit 1
fi
