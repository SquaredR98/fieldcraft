# T1 · Vite + React: a multi-step intake form

Make a Vite + React + TypeScript app with a three-step form:
1. Name (required) and email (required).
2. "Do you have allergies?" (yes / no). Only if yes: "Which?" (required).
3. Preferred contact time (one of morning / afternoon / evening).

Show a review of every answer before submitting. On submit, print the answers
to the page.

**Done when:** `npm run build` passes; answering "no" never asks "Which?";
the review lists the answers and Edit returns to a step; Submit prints them.
