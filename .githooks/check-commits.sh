#!/bin/sh
# Checks commits against the authorship policy.
# Usage: sh .githooks/check-commits.sh <git rev-list arguments>
#   sh .githooks/check-commits.sh origin/development..HEAD
# Used by the pre-push hook and by .github/workflows/commit-policy.yml.
. "$(dirname -- "$0")/policy.sh"

if [ $# -eq 0 ]; then
  echo "usage: check-commits.sh <rev-list arguments>, for example origin/development..HEAD" >&2
  exit 2
fi
if [ ! -f "$ALLOWED_IDENTITIES_FILE" ]; then
  echo "commit-policy: $ALLOWED_IDENTITIES_FILE is missing." >&2
  exit 2
fi
if ! commits=$(git rev-list "$@"); then
  echo "commit-policy: could not list commits for: $*" >&2
  exit 2
fi

msg_file=$(mktemp 2>/dev/null || echo "${TMPDIR:-/tmp}/commit-policy-$$")
trap 'rm -f "$msg_file"' EXIT

total=0
bad=0
for c in $commits; do
  total=$((total + 1))
  report=''
  if ! out=$(check_identity author "$(git show -s --format='%an <%ae>' "$c")"); then
    report="$report
$out"
  fi
  if ! out=$(check_identity committer "$(git show -s --format='%cn <%ce>' "$c")"); then
    report="$report
$out"
  fi
  git show -s --format='%B' "$c" >"$msg_file"
  if ! out=$(check_message_file "$msg_file"); then
    report="$report
$out"
  fi
  if [ -n "$report" ]; then
    bad=$((bad + 1))
    echo "commit $(git show -s --format='%h "%s"' "$c")$report"
  fi
done

if [ $bad -ne 0 ]; then
  echo "commit-policy: $bad of $total new commit(s) break the authorship policy."
  print_fix_help
  exit 1
fi
echo "commit-policy: $total new commit(s) checked, no problems found."
exit 0
