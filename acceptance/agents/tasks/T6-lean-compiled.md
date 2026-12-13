# T6 · A compiled form that loads its text step by step

Take a form schema, compile it into the flow and its text, serve the text
from a small endpoint (any server), and render the form in the browser with
the lean engine so that each step's text is fetched only when it is reached.

**Done when:** it builds; the browser's network panel shows text requests
per step, not one up front; the form completes and submits.
