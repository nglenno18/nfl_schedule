# Universal development policy

Apply to every coding task, whether or not a skill is invoked. Preserve stricter project-specific requirements and explicit owner constraints.

## Git isolation
- Inspect repository status, default/integration branch, current commit and existing worktrees before editing. Fetch the latest integration branch; never reset or overwrite another agent's work.
- Create a unique task branch from the latest approved integration commit. Never develop directly on the integration branch. For concurrent local tasks, use a dedicated Git worktree per task (or a verified separate clone); in cloud use a verified isolated checkout and unique branch. If isolation cannot be verified, stop before editing shared files and report the blocker.
- Record branch, base SHA and worktree/checkout in the task checkpoint. Do not reuse another task's branch without explicit coordination. Never force-push, discard unrelated changes, or remove another worktree.
- Before integration fetch latest target, inspect overlapping edits and reconcile conflicts preserving both intended changes. Use a pull request, review the diff, and run targeted combined tests. Merge and deploy only with owner authorization. Report commit, PR, test results and deployment status separately. Do not claim worktree isolation based only on remote branches.

## Development discipline
- Clarify consequential ambiguity; preserve existing requirements and decisions. Keep changes narrowly scoped and avoid unrelated refactors.
- Review security, privacy, secrets, permissions, data integrity and regressions. Never commit credentials or personal data. Respect project-specific offline and synthetic-only restrictions.
- Use targeted tests first; avoid repeated expensive benchmarks, packaging or full regression runs unless needed or authorized. Never bypass explicitly prohibited tests. State skipped tests and remaining risks.
- Maintain concise durable checkpoints: requirements, decisions, branch/base/head, changed files, tests, blockers and next steps. Read relevant checkpoints instead of repeatedly ingesting full histories.
- Do not claim unverified implementation, testing, installation or deployment. Preserve existing skill instructions; do not substitute guessed originals.

## Shared workflow
Policy source: https://github.com/nglenno18/dev-skills (snapshot 7b670e9). When Superpowers is installed, map interview-me to brainstorming, create-design to writing-plans, and build to executing-plans. Otherwise follow equivalent steps manually. Require owner approval of implementation scope before coding; default to inline execution and targeted tests. Never infer merge or deployment approval. Preserve existing project-specific instructions. Native skill availability must be verified, not assumed.

## Codex skill availability warning
- At the start of a Codex task that would materially benefit from Superpowers (requirements, design, nontrivial implementation, debugging, testing, review or integration), check actual skill availability using the current harness. If missing or unverifiable, warn the owner once before substantive work, distinguishing confirmed absence from uncertainty. Recommend connecting/installing Superpowers in Codex; do not install without authorization or block otherwise permitted work solely because it is absent. Follow equivalent manual workflows and all project constraints. Skip the warning for trivial edits and routine questions.

Policy warning source: dev-skills commit de1ca32.
