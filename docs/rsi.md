# RSI in Filmcore

## The problem this solves

Everything working in this repository today depends on a person remembering it. The
Z-up trap, the black metal, the blown-out monolith — each took one look at a rendered
image to find, and none of them would survive a fresh session. Next week the same three
mistakes come back.

RSI here means one thing: **every failure becomes a check that runs before the next
task, whether or not anyone remembers it.**

## What this is not

- Not weight updates. No model is being trained.
- Not autonomous filmmaking. A human or an agent still decides what the shot is.
- Not a knowledge base. Documentation that nobody opens changes nothing — that was the
  lesson of mneme, where a 19-decision ledger produced zero voluntary lookups in a
  whole session. What changed behaviour was exit codes.

So a skill here is not a paragraph. **A skill is a predicate plus the paragraph that
explains it.**

## The three loops

### 1. Execution loop

```
POST /tasks {kind:"set", pipe}     -> sculta eval  -> .glb  + eval log (bbox, watertight)
POST /tasks {kind:"render", times} -> headless chrome -> png + pixel stats (mean, clip, dark)
```

Every run leaves evidence. Nothing is judged from memory.

### 2. Check loop

`skills/<slug>/check.mjs` exports `check(ctx)` returning `null` or
`{ message, fix, skill }`. All checks whose `applies` matches the task kind run
automatically. A violation blocks the task result and is recorded as a lesson.

This is the part that makes the loop closed. A skill that cannot fail is decoration:
- `thin-axis` reads the eval log and refuses a "floor" whose thin axis is not z.
- `exposure` reads the renderer's own pixel stats and refuses a frame that is clipped
  or black.
- `metal-env` refuses a scene with metallic materials and no environment map.
- `bundle-specifier` refuses a profile whose bundle list disagrees with the package name.

### 3. Deposition loop

| event | effect |
|---|---|
| a check fires | `fired += 1`, lesson recorded |
| feedback score ≥ 4 and verdict `accept` | the skills involved are marked confirmed |
| feedback verdict `revise` | the note becomes a **draft lesson**, not a skill |
| the same draft lesson signature appears twice | promoted to `active` — it now blocks |
| a check has not fired in 50 tasks | `retired` — checks that never fire are cost, not safety |

Promotion needs two independent hits because one-off feedback is noise. Retirement
matters just as much: an over-fitted check list eventually blocks good work, and that
failure mode is the reason most "self-improving" systems quietly stop being useful.

## The metric

`GET /metrics` returns, per day: tasks, first-pass successes, violations by skill.

**First-pass rate is the only claim we make.** If it does not rise while you submit
increasingly ambitious briefs, the RSI loop is not working and should be said out loud
rather than papered over with more checks.

## Why the service is an API and not a chat

So that scoring is part of the protocol. A task cannot be closed without an outcome
record; feedback is a request, not a conversation. The loop has a shape that can be
measured, tested, and reviewed — including reviewed by someone who was not in the room
when the skill was written.
