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

## Mandatory durable backlog capture
- At task start, identify and read the repository's designated backlog (default root TODO.md; preserve an existing designated alternative). Create one only if none exists.
- Capture actionable owner requests, deferred features, bugs, unresolved decisions, blockers and follow-ups as soon as identified, including during requirements interviews, design discussions, implementation, review and handoff. Do not wait for build approval to record documentation-only backlog items; respect repository write and integration authorization.
- Before ending or handing off a task, reconcile new requests against the backlog, deduplicate, preserve constraints and mark completed only with verification evidence. Record pending branch/PR status separately from merged or deployed status.
- For concurrent threads, fetch the latest backlog before publishing a batch, preserve others' entries and reconcile through the normal isolated branch/PR workflow. If unable to persist or integrate, explicitly report the exact uncaptured items and pending PR or blocker. Never claim that chat context automatically updates files.
- Apply this policy in every project and every development phase, including interview-me, create-design, build and handoff. Backlog updates are documentation, not permission to implement deferred work.

### Interview saves and GitHub updates
- During requirements and design interviews, record each decision, correction, open question and actionable TODO in the local working copy as it arises. Update existing entries when answers change. Keep notes concise and exclude sensitive details.
- An answer or the end of a chat turn is not a publication checkpoint. Do not fetch, commit, push, or update a GitHub issue or PR for each answer. Continue the interview without routine sync reports.
- Batch pending changes when the interview ends, before a handoff or phase transition, or when the owner requests a push. For long interviews, an agreed milestone or a planned pause where local work may be lost can also justify a batch. Skip empty updates.
- At a checkpoint, reconcile the latest shared documents with local changes, review the diff and publish one authorized batch through the task branch and PR. Preserve merge and deployment approval gates.
- If local storage is unavailable, keep a short running summary in the conversation and flag its limits. If a batch cannot be published, identify what remains unsynced and include it in any handoff. Never assume a new chat can access local files.

## Policy freshness and new projects
- At the start of a new development session or resumed handoff, check the canonical nglenno18/dev-skills main AGENTS.md revision once using lightweight metadata when available. Compare its blob SHA or revision with the last applied revision. Retrieve full policy only when changed or no cached policy exists. Do not poll per message, test or edit. If unavailable, continue with the local policy and disclose that freshness could not be verified.
- Preserve stricter project-specific instructions; reconcile policy updates through approved documentation changes, not silent overwrites. Never claim automatic plugin updates or installation.
- When initializing a new project, incorporate the current universal policy into root AGENTS.md, identify or create the designated TODO.md, record the policy revision, and verify instruction discovery. Reconcile prior actionable requests when onboarding an existing project; do not mark unverified work complete.

Applied universal policy revision: 35b829798a51ce74d7e324829101c04e981035ac.

Interview saves and backlog publication timing only (dev-skills PR #11, AGENTS.md blob 86b3b9e8d5e06d5a426862b766f9b648ba20307a).
