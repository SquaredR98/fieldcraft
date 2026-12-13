# Brief: build with FieldCraft 2.0 as a new developer

You are a developer who has never seen FieldCraft. You have exactly two things:

1. `fieldcraft.tgz`, the package as it will be published (`@squaredr/fieldcraft`).
2. `docs/`, its public documentation (start with `docs/README.md`, then
   `docs/docs-v2/index.md`).

You do **not** have its source code. Do not look for it, and do not open
`node_modules/@squaredr/fieldcraft/dist` to work out how something works: if
the docs do not tell you, that is a finding. (Reading its `.d.ts` types is
fine; editors show them to every developer.)

## Do

1. Take one task card from `tasks/`. Work in a new empty folder outside this
   kit.
2. Install with plain npm: `npm i <path>/fieldcraft.tgz` plus what the docs
   say you need.
3. Build what the card asks, using only the docs. Check each "Done when"
   yourself (run it).
4. Stop when the card is done, after 45 minutes, or at the third blocker you
   cannot get past from the docs.

## Report

Append to `findings/<task-id>.md` in exactly this format, nothing else:

```
## <task id> · <model or person> · <date>
result: done | partly | blocked
minutes: <n>
- [docs|api|types|install|bug] <doc page or API> — <what happened> — <what would have helped>
```

One line per finding. A finding is any place you stalled, guessed, got an
error, or found the docs and the package disagreeing. Include small ones; a
clean run with no findings is also a result. Keep code out of the report
unless one line shows the problem.
