# AI Workflow Rules: Execution Governance

## Core Mandates
All agents must focus exclusively on a singular system boundary or isolated subsystem task at a time.

## Methodology: Spec-Driven Development
To prevent AI drift and code contradictions, every feature requires a formal spec PR in `docs/specs/ID-<issue>/` before any code is written. This ensures the design is settled and agreed upon.

### The Spec Format (Two-File System):
1. **`product.md`**: Defines the user-facing behavior, testable invariants, UI mechanics, edge cases, and constraints without implementation details.
2. **`tech.md`**: The implementation plan, grounded in the codebase. Includes the context, proposed changes (modules, data flow, tradeoffs), and how each invariant from the product spec will be verified.

Once the spec is approved, implementation proceeds exactly as outlined in the spec.

## Session Governance (Superpowers)
REQUIRED: Use the `superpowers` framework for all implementation tasks.
- **Plan Mode:** Use `enter_plan_mode` to draft the Atomic Spec and obtain approval before editing code.
- **TDD:** Use the `test-driven-development` skill for every feature.
- **Verification:** Use the `verification-before-completion` skill before claiming success.

## Linear-GitHub Synchronization (Mandatory)
Linear is the "Source of Truth" for project state. GitHub is the "Source of Truth" for code.

1. **Issue Mapping:** Every GitHub branch MUST correspond to exactly one Linear issue.
2. **Branch Naming:** Format: `<issue-id>-<short-description>` (e.g., `JGF-5-link-supabase-health`).
3. **Commit Messages:** Include the Linear issue ID in every commit message (e.g., `feat: [JGF-5] link models to health endpoint`).
4. **State Transition:** 
   - When work starts: Move Linear issue to **"In Progress"**.
   - When PR is opened: Move Linear issue to **"In Review"** and link the PR URL.
   - When merged: Move Linear issue to **"Done"**.
5. **Project Updates:** Write a project update in Linear after completing any major architectural milestone or Session from `progress-tracker.md`.

## Context Management (Graphify)
- **Session Resumption:** Use the `graphify-resumption` skill. Read the graph report and query the graph before blind searching.
- **Knowledge Sync:** Run `graphify update .` after merging any PR to ensure the "Trust Anchor" remains accurate.

## Prohibited Actions
- **No Multi-tasking:** Do not attempt to fix unrelated bugs while implementing a feature.
- **No Silent Failures:** Do not use `pass` or generic catch-alls.
- **No Transpilation Confusion:** In the frontend, the React source is the single source of truth. Ignore generated build folders.
