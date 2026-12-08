# Layout Improvements — Temporary Exceptions

Checklist of temporary test/threshold exceptions introduced during the layout improvement phases. Each item must be resolved and removed at its target phase.

- [ ] Restore `drift-detection` aspect ratio limit in `test/layout/acceptance.test.ts` from `3.0` back to `2.5` (target: Phase 3). Caused by removing the group fold in Phase 2 (`1.99 -> 2.95`).

