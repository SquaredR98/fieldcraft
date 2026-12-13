# Consumer acceptance

Tests `@squaredr/fieldcraft` the way a user meets it: the packed tarball,
installed with plain npm, outside this monorepo. Two halves.

## 1. Apps (automatic)

```sh
node acceptance/run.mjs            # build, pack, then every app
node acceptance/run.mjs vite next  # some apps
node acceptance/run.mjs --no-build # reuse the last build
```

It copies each app to a temp folder (`<tmp>/fc-acceptance/<app>`), installs
the tarball there, and prints one line per check; a failure prints the last
lines of its log and the log's path. Nothing else is printed, so a run costs a
model a few lines of reading.

| App           | Proves                                                                                                       |
| ------------- | ------------------------------------------------------------------------------------------------------------ |
| `node-engine` | installs without React; every engine-side subpath typechecks under NodeNext; all `tooling/scenarios` pass; templates, data, webhook, lean engine run |
| `vite-react`  | builds in Vite; in a browser: a template filled and submitted, the review step, the address PIN picking the state, a `useField` custom field with German text, `FormDialog` focus |
| `next-ssr`    | builds in Next.js; the server's HTML has the real fields; hydrates without errors; takes input              |

Add a check to an app when a docs page or a bug calls for it.

## 2. New developers and other models (by hand or by agent)

```sh
node acceptance/run.mjs --kit
```

makes `<tmp>/fc-acceptance/kit/`: `fieldcraft.tgz`, `docs/` (README and the
2.0 docs, no source), `BRIEF.md`, `tasks/T1..T6`, `findings/`. Hand one task
to one tester. Testers never see the source; what the docs do not answer is
the finding.

### Running it with other models

Any model with a terminal and files (Claude Code, Codex CLI, Gemini CLI,
Cursor, Aider…) can take a task. Open it in an empty folder next to the kit
and give it this prompt, changing only the task:

> Read `../kit/BRIEF.md` and do task `../kit/tasks/T3-node-server.md` exactly
> as the brief says. Use only `../kit/fieldcraft.tgz` and `../kit/docs/`.
> When you stop, append your report to `../kit/findings/T3.md` in the brief's
> format and nothing else.

Run different tasks in parallel, one model each; running the same task on two
models finds more than either alone. Keep a model's run to one task: a fresh
context per task is cheaper and gives an honest "new developer" read.

**Chat-only models** (no terminal): paste `BRIEF.md`, the task card and the
docs pages it needs, and ask for the full code plus the report. Run the code
yourself; add anything that fails as a finding.

### After a round

Copy the kit's `findings/*.md` into `acceptance/findings/`. Each finding is
fixed in the docs or the package, then the task is run again until it comes
back clean. Record what changed in `packages/fieldcraft/CHANGELOG.md` as
usual.
