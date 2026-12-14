# T3 · Node: validate and deliver on the server

In a plain Node + TypeScript project (no React), load one of the package's
ready-made templates, check a submitted answer object against it on the
server (report which fields are wrong), and deliver valid answers to a
webhook with a signing secret. Also show (typecheck only, no database needed)
how a Postgres adapter would be configured.

**Done when:** `tsc` passes; a bad answer object lists its errors; a good
one is sent to the webhook (a local test server is fine); React is not
installed.
