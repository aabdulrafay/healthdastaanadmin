> Status: Current | Last updated: 2026-12-13

# Admin decisions

| Decision          | Current disposition                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------- |
| ADR 004, 012, 016 | Browser-managed session transport is Superseded by BFF HttpOnly SameSite=Strict cookies. |
| ADR 017           | Admin MFA is accepted, implementation pending (S2-01).                                   |

The portal keeps admin role navigation separate from backend authorization, sends explicitly shaped mutation payloads, retrieves practitioner credentials through the authenticated BFF, and presents identity merge and undo as explicit administrative actions. See [architecture](ARCHITECTURE.md).

## 2026-12-13: Human-only commit authorship

Commits are authored by the human developers listed in `.githooks/allowed-identities.txt`. Coding tools do not commit, push or add co-author trailers on their own. Local hooks and the Commit Policy workflow enforce this for new commits only; existing history is left as it is. Hook setup and details: [Git authorship governance](GIT_GOVERNANCE.md).
