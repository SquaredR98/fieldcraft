import type { FormEngineSchema, Section } from "../../../packages/fieldcraft/src/index";
import type { Scenario } from "../src/types";

// The deep-link guard (2.0): a URL can name a step, and goToStep(id) moves
// there only if the respondent has legitimately reached it. Mirrors
// packages/fieldcraft/__tests__/go-to-step.test.ts.

const enterprise = { field: "tier", operator: "eq" as const, value: "enterprise" };

function routed(displayMode: "conversational" | "stepped"): FormEngineSchema {
  const sections: Section[] = [
    {
      id: "plan",
      title: "Plan",
      questions: [
        { id: "name", type: "short_text", label: "Your name", required: true },
        { id: "tier", type: "short_text", label: "Which tier? (try: enterprise)" },
      ],
      onExit: { rules: [{ condition: enterprise, jumpTo: "enterprise" }] },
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
  ];
  return {
    id: `lab-deep-link-${displayMode}`,
    version: "1.0.0",
    title: "Deep link",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections,
  };
}

/** name → tier → e1 → done, answered so every step is valid. */
const walk: Scenario["steps"] = [
  { do: "setValue", field: "name", value: "Ada" },
  { do: "nextQuestion" },
  { do: "setValue", field: "tier", value: "enterprise" },
  { do: "nextQuestion" },
  { do: "nextQuestion", expect: { state: { currentQuestionId: "done", footprintIndex: 3 } } },
];

export const deepLinkScenarios: Scenario[] = [
  {
    id: "deep-link-cannot-skip-ahead",
    title: "Deep link · can't skip ahead",
    description:
      "A link to a step the respondent has not reached is refused. " +
      "Links along their own path work.",
    schema: routed("conversational"),
    steps: [
      {
        do: "goToStep",
        step: "e1",
        note: "Company name was never reached, so the link is refused and nothing moves.",
        expect: { returns: false, state: { currentQuestionId: "name", footprint: ["name"] } },
      },
      ...walk,
      {
        do: "goToStep",
        step: "name",
        note: "Back along the path: allowed.",
        expect: { returns: true, state: { currentQuestionId: "name", footprintIndex: 0 } },
      },
      {
        do: "goToStep",
        step: "done",
        note: "Forward along the path, every step on the way still answered: allowed.",
        expect: { returns: true, state: { currentQuestionId: "done", footprintIndex: 3 } },
      },
    ],
  },
  {
    id: "deep-link-blocked",
    title: "Deep link · blocked by a cleared answer or a changed route",
    description:
      "A link forward is refused if it would skip a step that is no longer valid, " +
      "or a step on a branch the respondent left.",
    schema: routed("conversational"),
    steps: [
      ...walk,
      { do: "goToStep", step: "name", expect: { returns: true } },
      { do: "setValue", field: "name", value: "" },
      {
        do: "goToStep",
        step: "done",
        note: "Your name is required and now empty, so jumping past it is refused.",
        expect: { returns: false, state: { currentQuestionId: "name" } },
      },
      { do: "setValue", field: "name", value: "Ada" },
      { do: "goToStep", step: "tier", expect: { returns: true } },
      {
        do: "setValue",
        field: "tier",
        value: "basic",
        note: "The route now leads to General, so Company name is off the path.",
        expect: { state: { footprint: ["name", "tier"] } },
      },
      {
        do: "goToStep",
        step: "e1",
        note: "A link to the abandoned branch is refused.",
        expect: { returns: false, state: { currentQuestionId: "tier" } },
      },
    ],
  },
  {
    id: "deep-link-stepped",
    title: "Deep link · stepped sections",
    description: "In stepped mode a link names a section. The same rules apply.",
    schema: routed("stepped"),
    steps: [
      {
        do: "goToStep",
        step: "end",
        note: "Wrap up was never reached: refused.",
        expect: { returns: false, state: { currentSectionId: "plan" } },
      },
      { do: "setValue", field: "name", value: "Ada" },
      { do: "setValue", field: "tier", value: "enterprise" },
      { do: "nextSection" },
      { do: "nextSection", expect: { state: { currentSectionId: "end" } } },
      {
        do: "goToStep",
        step: "plan",
        expect: { returns: true, state: { currentSectionId: "plan", footprintIndex: 0 } },
      },
      {
        do: "goToStep",
        step: "end",
        note: "Forward along the path: allowed, since Plan and Enterprise are still valid.",
        expect: { returns: true, state: { currentSectionId: "end", footprintIndex: 2 } },
      },
    ],
  },
];
