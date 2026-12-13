# Shared commit authorship policy for the Git hooks and the Commit Policy workflow.
# POSIX sh. Works with Git for Windows, Linux and macOS. Sourced, not run directly.
# The policy is documented in docs/GIT_GOVERNANCE.md.

# Byte-wise matching gives the same results on every platform, including emoji.
LC_ALL=C
export LC_ALL

POLICY_DIR=${POLICY_DIR:-$(CDPATH='' cd -- "$(dirname -- "$0")" && pwd)}
ALLOWED_IDENTITIES_FILE=${ALLOWED_IDENTITIES_FILE:-$POLICY_DIR/allowed-identities.txt}

# Committer GitHub uses for merges, squashes and edits made on github.com.
GITHUB_WEB_COMMITTER_EMAIL='noreply@github.com'

# Known AI agent identities. Matched case-insensitively against "name <email>".
# Email domains and GitHub noreply accounts that belong to coding agents and bots.
AI_EMAIL_RE='@(anthropic\.com|openai\.com|cursor\.(com|sh)|windsurf\.com|codeium\.com|cline\.bot|roocode\.com|devin\.ai|cognition\.ai|aider\.chat|tabnine\.com)>|(copilot|codex|claude|gemini|antigravity|devin|cursor|codeium|windsurf|jules|\[bot\])[^<>]*@users\.noreply\.github\.com>'
# Display names used by coding agents. Anchored to the whole name so that ordinary
# human names that only contain one of these words still pass.
AI_NAME_RE='^[[:space:]]*(claude( code| opus| sonnet| haiku| fable| ai| [0-9][^<]*)?|(github )?copilot( agent| coding agent| swe agent)?|copilot-swe-agent|(openai )?codex|chatgpt|gpt-?[0-9][^<]*|(google )?gemini( code assist| cli| agent)?|gemini-code-assist|antigravity|cursor( agent)?|cursoragent|windsurf|codeium|cline|roo( code)?|devin( ai)?|aider|amazon q( developer)?|codewhisperer|tabnine|(google )?jules|[^<]*\[bot\])[[:space:]]*<'
# Promotional lines such as "Generated with [Claude Code](...)".
AI_BRANDING_RE='^[^[:alnum:]]*generated (with|by|using) \[?(github |openai |google |anthropic )?(claude|copilot|codex|chatgpt|openai|gemini|antigravity|cursor|windsurf|codeium|cline|roo|devin|aider)'
# Trailers that coding agents add automatically to link their sessions.
AI_TRAILER_RE='^[[:space:]]*(claude-session|agent-logs-url)[[:space:]]*:'

policy_lc() {
  printf '%s' "$1" | tr '[:upper:]' '[:lower:]'
}

# is_ai_identity "Name <email>" -> 0 when the identity belongs to a known AI agent.
is_ai_identity() {
  _id=$1
  case $_id in
    *'<'*) ;;
    *) _id="$_id <>" ;;
  esac
  policy_lc "$_id" | grep -Eq -e "$AI_EMAIL_RE" -e "$AI_NAME_RE"
}

# is_allowed_email "email" -> 0 when the email is in allowed-identities.txt, or is
# the GitHub noreply address of an allowed GitHub username.
is_allowed_email() {
  [ -n "$1" ] || return 1
  [ -f "$ALLOWED_IDENTITIES_FILE" ] || return 1
  awk -v e="$(policy_lc "$1")" '
    { sub(/\r$/, "") }
    /^[[:space:]]*(#|$)/ { next }
    {
      line = tolower($0)
      if (!match(line, /<[^>]*>/)) next
      if (substr(line, RSTART + 1, RLENGTH - 2) == e) { found = 1; exit }
      n = split(substr(line, RSTART + RLENGTH), parts, /[[:space:]]+/)
      for (i = 1; i <= n; i++) {
        u = parts[i]
        if (u == "") continue
        noreply = u "@users.noreply.github.com"
        if (e == noreply) { found = 1; exit }
        p = index(e, "+")
        if (p > 1 && substr(e, 1, p - 1) ~ /^[0-9]+$/ && substr(e, p + 1) == noreply) { found = 1; exit }
      }
    }
    END { exit found ? 0 : 1 }
  ' "$ALLOWED_IDENTITIES_FILE"
}

# check_identity "label" "Name <email>" -> prints a reason and returns 1 on a violation.
check_identity() {
  _label=$1
  _ident=$2
  _email=$(printf '%s' "$_ident" | sed -n 's/.*<\(.*\)>.*/\1/p')
  if is_ai_identity "$_ident"; then
    echo "  $_label is an AI agent identity: $_ident"
    return 1
  fi
  if [ "$_label" = committer ] && [ "$(policy_lc "$_email")" = "$GITHUB_WEB_COMMITTER_EMAIL" ]; then
    return 0
  fi
  if ! is_allowed_email "$_email"; then
    echo "  $_label is not in .githooks/allowed-identities.txt: $_ident"
    return 1
  fi
  return 0
}

# check_message_file FILE [commit-msg] -> prints each prohibited line, returns 1 if any.
# With "commit-msg", lines Git strips (comments and the -v diff) are skipped.
check_message_file() {
  _mode=${2:-}
  _status=0
  _tmp_lines=$(awk -v mode="$_mode" '
    { sub(/\r$/, "") }
    mode == "commit-msg" && /^# -+ >8 -+$/ { exit }
    mode == "commit-msg" && /^#/ { next }
    { print }
  ' "$1")
  while IFS= read -r _line; do
    _low=$(policy_lc "$_line")
    if printf '%s\n' "$_low" | grep -Eq '^[[:space:]]*(co-authored-by|signed-off-by)[[:space:]]*:'; then
      _value=$(printf '%s' "$_line" | sed 's/^[^:]*:[[:space:]]*//')
      if is_ai_identity "$_value"; then
        echo "  AI agent trailer: $_line"
        _status=1
      fi
    elif printf '%s\n' "$_low" | grep -Eq -e "$AI_BRANDING_RE" -e "$AI_TRAILER_RE"; then
      echo "  automatic AI attribution line: $_line"
      _status=1
    fi
  done <<EOF
$_tmp_lines
EOF
  return $_status
}

print_fix_help() {
  cat <<'EOF'

How to fix (nothing has been changed for you):
  - AI trailer or attribution line in a commit that is not pushed yet:
      git commit --amend          then delete the line and save.
    For an older unpushed commit, ask the developer who owns the branch before
    rewording it; never rewrite commits that are already pushed.
  - Wrong or missing identity: set your approved identity for this repository only
      git config --local user.name  "Your Name"
      git config --local user.email "you@example.com"
    then, for an unpushed commit you made:  git commit --amend --reset-author --no-edit
  - New teammate: add their name and email to .githooks/allowed-identities.txt in a
    reviewed pull request.
  - Already pushed: do not force push. Tell the repository owner.
  - Human co-authors are allowed:  Co-authored-by: Name <email>
  See docs/GIT_GOVERNANCE.md.
EOF
}
