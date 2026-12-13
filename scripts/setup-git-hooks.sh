#!/bin/sh
# Turns on the repository Git hooks for this clone only (Linux, macOS, Git Bash).
# Usage: sh scripts/setup-git-hooks.sh
set -eu
cd "$(git rev-parse --show-toplevel)"

git config --local core.hooksPath .githooks
chmod +x .githooks/commit-msg .githooks/pre-commit .githooks/pre-push .githooks/check-commits.sh
echo "core.hooksPath is now $(git config --local core.hooksPath) for this clone."

POLICY_DIR=.githooks
. .githooks/policy.sh
email=$(git config user.email || true)
if [ -z "$email" ]; then
  echo "Warning: no user.email is set. Set it with: git config --local user.email \"you@example.com\""
elif is_allowed_email "$email"; then
  echo "Your Git email $email is in .githooks/allowed-identities.txt."
else
  echo "Warning: your Git email $email is not in .githooks/allowed-identities.txt, so commits will be rejected."
fi
