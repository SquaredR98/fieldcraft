import { fileURLToPath } from "node:url";

// The Lab shows the 2.0 engine. The form on stage is still the 1.x React
// renderer (frozen until the React phase), which imports its engine from
// @squaredr/fieldcraft-core, as does the scenarios package. Pointing that
// import at @squaredr/fieldcraft runs them on the 2.0 engine, whose public
// API is a superset of 1.x. Exact match only: nothing else is redirected.
//
// The target is resolved here, from the Lab, through the package's own
// exports, so it works from importers that do not depend on @squaredr/fieldcraft.
const fieldcraft = fileURLToPath(import.meta.resolve("@squaredr/fieldcraft"));

export const engineAlias = [{ find: /^@squaredr\/fieldcraft-core$/, replacement: fieldcraft }];
