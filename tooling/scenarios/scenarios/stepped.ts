import type { FormEngineSchema, Section } from "../../../packages/fieldcraft/src/index";
import type { Scenario } from "../src/types";

// Stepped mode: a step is a section, and the footprint is the sections the
// respondent was on. 2.0 only — core 1.x leaves the stepped footprint empty.
// Mirrors packages/fieldcraft/__tests__/footprint-stepped.test.ts.

const route = (value: string) => ({ field: "tier", operator: "eq" as const, value });

/** Plan → Enterprise when tier = enterprise, otherwise Plan → General. Both end at Wrap up. */
const routed: FormEngineSchema = {
  id: "lab-stepped-routed",
  version: "1.0.0",
  title: "Stepped",
  submitAction: { type: "callback" },
  settings: { displayMode: "stepped" },
  sections: [
    {
      id: "plan",
      title: "Plan",
      questions: [{ id: "tier", type: "short_text", label: "Which tier? (try: enterprise)" }],
      onExit: { rules: [{ condition: route("enterprise"), jumpTo: "enterprise" }] },
    },
    {
      id: "general",
      title: "General",
      questions: [{ id: "g1", type: "short_text", label: "General question" }],
      onExit: { rules: [], default: "end" },
    },
    {
      id: "enterprise",
      title: "Enterprise",
      questions: [{ id: "e1", type: "short_text", label: "Company name" }],
    },
    {
      id: "end",
      title: "Wrap up",
      questions: [{ id: "done", type: "short_text", label: "Anything else?" }],
    },
  ] satisfies Section[],
};

const path = (footprint: string[], footprintIndex: number) => ({
  state: { currentSectionId: footprint[footprintIndex], footprint, footprintIndex },
});

export const steppedScenarios: Scenario[] = [
  {
    id: "stepped-back-after-jump",
    title: "Stepped · Back after a jump",
    description: "Back retraces the sections taken: Enterprise → Plan, never into General.",
    schema: routed,
    steps: [
      { do: "setValue", field: "tier", value: "enterprise" },
      { do: "nextSection", expect: path(["plan", "enterprise"], 1) },
      { do: "nextSection", expect: path(["plan", "enterprise", "end"], 2) },
      { do: "prevSection", expect: path(["plan", "enterprise", "end"], 1) },
      {
        do: "prevSection",
        note: "Schema order would go to General; the path says Plan.",
        expect: path(["plan", "enterprise", "end"], 0),
      },
      {
        do: "nextSection",
        note: "The path ahead is kept, so Next follows it.",
        expect: path(["plan", "enterprise", "end"], 1),
      },
    ],
  },
  {
    id: "stepped-abandoned-branch",
    title: "Stepped · Back skips an abandoned branch",
    description:
      "Go to General, come back, switch to Enterprise. Back now returns to Plan, not to General.",
    schema: routed,
    steps: [
      { do: "setValue", field: "tier", value: "basic" },
      { do: "nextSection", expect: path(["plan", "general"], 1) },
      { do: "prevSection", expect: path(["plan", "general"], 0) },
      {
        do: "setValue",
        field: "tier",
        value: "enterprise",
        note: "The route changes, so the path is cut after Plan.",
        expect: path(["plan"], 0),
      },
      { do: "nextSection", expect: path(["plan", "enterprise"], 1) },
      {
        do: "prevSection",
        note: "1.x went to General here: its visited list remembered the abandoned branch.",
        expect: path(["plan", "enterprise"], 0),
      },
    ],
  },
  {
    id: "stepped-jump-to",
    title: "Stepped · jumpTo along the path",
    description: "Jumping to a section already on the path moves back along it and keeps the rest.",
    schema: routed,
    steps: [
      { do: "setValue", field: "tier", value: "enterprise" },
      { do: "nextSection" },
      { do: "nextSection", expect: path(["plan", "enterprise", "end"], 2) },
      { do: "jumpTo", section: "plan", expect: path(["plan", "enterprise", "end"], 0) },
      {
        do: "jumpTo",
        section: "general",
        note: "General is not on the path, so this is a new branch.",
        expect: path(["plan", "general"], 1),
      },
    ],
  },
];
