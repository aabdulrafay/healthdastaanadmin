> Status: Current | Last updated: 2026-12-13

# Git authorship governance

Commits in this repository are written and owned by the team's human developers. AI coding agents may prepare changes but must not commit as themselves, add themselves as co-authors, or push on their own. The agent rule is the Authorship section of [AGENTS.md](../AGENTS.md). This page explains how the rule is enforced and what developers and repository admins need to do.

## What is checked

| Check                 | Where                                                            | What it rejects                                                                                                                                              |
| --------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Identity              | `pre-commit` hook                                                | A missing Git identity, an AI agent identity, or an email that is not in [allowed-identities.txt](../.githooks/allowed-identities.txt)                       |
| Message               | `commit-msg` hook                                                | `Co-authored-by` or `Signed-off-by` trailers naming an AI agent, "Generated with Claude Code"-style lines, and `Claude-Session` or `Agent-Logs-Url` trailers |
| Outgoing commits      | `pre-push` hook                                                  | Both checks above, for the commits that are not on the remote yet                                                                                            |
| New commits on GitHub | [Commit Policy workflow](../.github/workflows/commit-policy.yml) | Both checks above, for the commits a pull request or push adds                                                                                               |

The checks allow:

- human co-authors, for example `Co-authored-by: Hassan Zahid <hassanzahid7936@gmail.com>`;
- commit messages that mention AI tools in ordinary text, such as "Fix the Copilot instructions link";
- merges, squashes and edits made on github.com, which GitHub commits as `GitHub <noreply@github.com>`;
- the GitHub noreply address of an allowed GitHub username, such as `154729562+aabdulrafay@users.noreply.github.com`;
- other AI disclosure lines that do not claim authorship, if the university or team requires them.

Emails are compared case-insensitively. Names are not checked, because team members use several spellings. A commit fails if its author name is itself an AI agent name such as `Claude` or `Copilot`.

The workflow checks only new commits. For a pull request it checks the head commits that are on neither the base branch nor `main`. For a push it checks the commits added since the previous tip; on a branch other than `main`, it also skips commits already on `main`. It uses the policy files from the base, so a pull request cannot approve itself by editing the allowlist. The workflow has read-only permissions and never changes commits.

## Developer setup

Run once in each clone. It changes only this clone's `.git/config`, never the global Git configuration.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\setup-git-hooks.ps1
```

```sh
sh scripts/setup-git-hooks.sh
```

Both set `git config --local core.hooksPath .githooks` and report whether your Git email is allowed. If it is not, set your own identity for this repository:

```sh
git config --local user.name "Your Name"
git config --local user.email "you@example.com"
```

Check commits by hand before opening a pull request:

```sh
sh .githooks/check-commits.sh HEAD --not origin/development origin/main
```

When a hook rejects something it prints the commit and the reason, and it changes nothing. Fix an unpushed commit with `git commit --amend`. Never rewrite pushed commits; tell the repository owner instead.

New teammates are added to [allowed-identities.txt](../.githooks/allowed-identities.txt) in a reviewed pull request. The line format is `Name <email> github-username`. The username is optional and only allows that account's GitHub noreply address. The file never holds passwords or tokens.

## Agent settings in this repository

| Tool                   | File                                                                                      | Setting                                                                                                                                                                                                                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Claude Code            | [CLAUDE.md](../CLAUDE.md) and `.claude/settings.json`                                     | Imports AGENTS.md. `attribution.commit` and `attribution.pr` are empty, so Claude Code adds no co-author trailer or pull request footer. Commit, push, merge, rebase, reset, tag, branch deletion and `gh pr create` or `gh pr merge` always ask for approval. Identity changes, `core.hooksPath` changes and `--no-verify` are denied. |
| GitHub Copilot         | [copilot-instructions.md](../.github/copilot-instructions.md) and `.vscode/settings.json` | Points to AGENTS.md. `git.addAICoAuthor` is `off`, and commit message generation is told not to add trailers.                                                                                                                                                                                                                           |
| Codex                  | `.codex/config.toml`                                                                      | `commit_attribution = ""`. Codex reads it only when the project is trusted.                                                                                                                                                                                                                                                             |
| Gemini and Antigravity | [GEMINI.md](../GEMINI.md)                                                                 | Points to AGENTS.md and restates the rule. Antigravity also reads AGENTS.md directly.                                                                                                                                                                                                                                                   |

Settings in these files can be overridden by personal settings, so the hooks and the workflow remain the real controls.

## Repository admin setup

These steps change GitHub settings and need an admin. Nothing here has been applied automatically.

1. Push the branch that adds the policy and let the **Commit Policy** workflow run once, so GitHub knows the check name.
2. Open **Settings → Rules → Rulesets → New ruleset → New branch ruleset**. Name it `Protected branches`, set enforcement to **Active**, and target `main`, `development` and `stagging`.
3. Turn on **Restrict deletions**, **Block force pushes** and **Require a pull request before merging** with at least one approval. Turn on **Dismiss stale pull request approvals when new commits are pushed**.
4. Turn on **Require status checks to pass** and add `Commit authorship policy`, plus the existing build, lint and test checks the team requires. Turn on **Require branches to be up to date before merging**.
5. Keep the **Bypass list** empty, or limit it to the repository owner for emergencies.
6. Optional: turn on **Require signed commits** after every developer has set up commit signing. It proves who made a commit, which the email allowlist cannot do.
7. Under **Settings → Collaborators and teams**, give only the team members write access.
8. Under **Settings → GitHub Apps** and **Settings → Integrations**, remove apps that the team does not use, and do not give coding agent apps write access. For GitHub Copilot coding agent, an organization or account owner can turn it off in the Copilot policy settings.
9. Under **Settings → Actions → General**, set **Workflow permissions** to **Read repository contents and packages permissions**, and leave **Allow GitHub Actions to create and approve pull requests** off.

## Known limitations

- Hooks run only after a developer runs the setup script, and `--no-verify` skips them. The workflow and the ruleset cover both cases.
- A Git email can be set to any value, so the allowlist stops accidental and automatic attribution, not deliberate impersonation. Signed commits are needed for proof of identity.
- AI names and domains are matched against a fixed list in [policy.sh](../.githooks/policy.sh). A new agent with a new identity is still rejected by the email allowlist, but a new co-author trailer is only caught once it is added to the list.
- Bot accounts such as Dependabot are not allowed. If the team adds one, add its email to the allowlist in a reviewed pull request.
- Older history is never checked or changed by the hooks or the workflow.
