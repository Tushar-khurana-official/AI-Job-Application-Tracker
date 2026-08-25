# Architecture notes

## Status transitions (StatusHistory)

`Application.status` is never updated in isolation. `statusService.transitionStatus()`
wraps the read + update + history-insert in a single `prisma.$transaction`, so:
- The current status and its history can never drift apart (no update without a
  matching history row, and vice versa).
- `fromStatus` is captured from the row read inside the transaction, not from
  stale client-supplied data, so concurrent requests can't corrupt the trail.
- The initial "Applied" state is also written as a history row on creation
  (`fromStatus: null`), so the timeline always starts from a real event
  instead of an implicit default the UI has to special-case.

This is what lets drafts and nudges reason about "how long has this been
stuck in Applied" using real timestamps rather than inferring it from
`updatedAt`.

## Bulk import pipeline

Two endpoints, `/import/postings` and `/import/drafts`, both follow the same
shape for robustness under bad/partial data:

1. **Validate every row up front** with Zod before touching the DB. Rows
   that fail validation (bad dates, missing fields, wrong enum values) are
   collected into a `failed` array with a reason — they never abort the
   whole batch.
2. **Single bulk insert**, not per-row `create()` calls: `prisma.createMany`
   does one round trip regardless of batch size, avoiding the N+1 pattern
   that would fall over on hundreds of rows.
3. **`skipDuplicates: true`** on `createMany` means re-running an import (or
   overlapping id ranges across two batches) does not throw — it's reported
   back as `skippedAsDuplicate` instead of a hard failure.
4. **Draft → posting linking is resolved in one query**: all `jobId`s in the
   incoming batch are collected into a `Set`, then a single
   `findMany({ where: { externalId: { in: [...] } } })` resolves them all
   at once into a `Map`, instead of querying per-row.
5. Response shape is consistent across both endpoints:
   `{ inserted, attempted, skippedAsDuplicate, failed: [{ row, reason }] }` —
   this makes the pipeline's behavior legible during evaluation (you can see
   exactly what happened to every row, not just a pass/fail count).

Tradeoff: `createMany` doesn't return the created rows' IDs, so if you need
those back to the caller (e.g., to immediately generate drafts against
freshly-imported postings), switch that endpoint to a loop of `upsert`s
inside a single `$transaction` instead — slightly slower, but you get real
row references back and true upsert (update-if-exists) semantics instead of
skip-if-exists.

## Nudges

Enqueuing (`services/queue.js`) and processing (`workers/nudgeWorker.js`)
are deliberately split: the API process only ever adds jobs to the BullMQ
queue and returns immediately; a separate worker process consumes them.
This means a slow or failing Twilio call never blocks or slows down the API
request/response cycle, and the worker can be scaled or restarted
independently of the web server.

The job is keyed by `jobId: nudge-${applicationId}` so re-creating an
application's nudge (e.g., if you add a "re-nudge me" feature later) is
idempotent rather than stacking duplicate scheduled jobs.

The worker re-reads the application's live status at fire time rather than
trusting anything captured at enqueue time — since the whole point of the
7-day delay is that the status may have changed in the meantime.
