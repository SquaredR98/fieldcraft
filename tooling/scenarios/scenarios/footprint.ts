import type { FormEngineSchema, Section } from "../../../packages/fieldcraft/src/index";
import type { Scenario } from "../src/types";

// The footprint: the path the respondent actually took, question ids only.
// Mirrors core/__tests__/footprint.test.ts.

function form(id: string, sections: Section[]): FormEngineSchema {
  return {
    id: `lab-footprint-${id}`,
    version: "1.0.0",
    title: "Footprint",
    submitAction: { type: "callback" },
    settings: { displayMode: "conversational" },
    sections,
  };
}

const plan = (onExit?: Section["onExit"]): Section => ({
  id: "plan",
  title: "Plan",
  questions: [
    { id: "name", type: "short_text", label: "Your name" },
    { id: "tier", type: "short_text", label: "Which tier? (try: enterprise)" },
  ],
  onExit,
});
const general: Section = {
  id: "general",
  title: "General",
  questions: [{ id: "g1", type: "short_text", label: "General question" }],
};
const enterprise: Section = {
  id: "enterprise",
  title: "Enterprise",
  questions: [{ id: "e1", type: "short_text", label: "Company name" }],
};
const branching = form("branching", [
  plan({
    rules: [
      { condition: { field: "tier", operator: "eq", value: "enterprise" }, jumpTo: "enterprise" },
    ],
  }),
  general,
  enterprise,
]);

export const footprintScenarios: Scenario[] = [
  {
    id: "footprint-back-after-jump",
    title: "Footprint · Back after a jump",
    description:
      "Back retraces the path taken: it returns to Tier, not into the skipped General section.",
    schema: branching,
    steps: [
      { do: "setValue", field: "name", value: "Ada" },
      { do: "nextQuestion", expect: { state: { footprint: ["name", "tier"], footprintIndex: 1 } } },
      { do: "setValue", field: "tier", value: "enterprise" },
      {
        do: "nextQuestion",
        expect: {
          state: { currentQuestionId: "e1", footprint: ["name", "tier", "e1"], footprintIndex: 2 },
        },
      },
      {
        do: "prevQuestion",
        note: "Schema order would go to General; the path says Tier.",
        expect: {
          returns: true,
          state: {
            currentQuestionId: "tier",
            currentSectionId: "plan",
            footprint: ["name", "tier", "e1"],
            footprintIndex: 1,
          },
        },
      },
      {
        do: "nextQuestion",
        note: "The path ahead is kept, so Next follows it without duplicating it.",
        expect: {
          state: { currentQuestionId: "e1", footprint: ["name", "tier", "e1"], footprintIndex: 2 },
        },
      },
    ],
  },
  {
    id: "footprint-changed-answer",
    title: "Footprint · changing an answer reroutes",
    description: "Going back to change Tier cuts the path after it. The abandoned answer is kept.",
    schema: branching,
    steps: [
      { do: "setValue", field: "name", value: "Ada" },
      { do: "nextQuestion" },
      { do: "setValue", field: "tier", value: "enterprise" },
      { do: "nextQuestion" },
      { do: "setValue", field: "e1", value: "Big Co" },
      {
        do: "prevQuestion",
        expect: { state: { footprint: ["name", "tier", "e1"], footprintIndex: 1 } },
      },
      {
        do: "setValue",
        field: "tier",
        value: "basic",
        note: "The route now leads to General, so everything after Tier is cut.",
        expect: {
          state: { footprint: ["name", "tier"], footprintIndex: 1, values: { e1: "Big Co" } },
        },
      },
      {
        do: "nextQuestion",
        expect: { state: { currentQuestionId: "g1", footprint: ["name", "tier", "g1"] } },
      },
    ],
  },
  {
    id: "footprint-loop",
    title: "Footprint · a deliberate loop",
    description:
      "Review can restart the form; the footprint records the revisit and Back retraces it.",
    schema: form("loop", [
      plan(),
      {
        id: "review",
        title: "Review",
        questions: [{ id: "redo", type: "short_text", label: "Start again? (yes/no)" }],
        onExit: {
          rules: [{ condition: { field: "redo", operator: "eq", value: "yes" }, jumpTo: "plan" }],
        },
      },
    ]),
    steps: [
      { do: "setValue", field: "name", value: "Ada" },
      { do: "nextQuestion" },
      { do: "setValue", field: "tier", value: "basic" },
      { do: "nextQuestion", expect: { state: { currentQuestionId: "redo" } } },
      { do: "setValue", field: "redo", value: "yes" },
      {
        do: "nextQuestion",
        note: "Back on the first question — but Back is still available, because the path says so.",
        expect: {
          state: {
            currentQuestionId: "name",
            footprint: ["name", "tier", "redo", "name"],
            footprintIndex: 3,
            canGoPrevQuestion: true,
          },
        },
      },
      {
        do: "prevQuestion",
        expect: { returns: true, state: { currentQuestionId: "redo", footprintIndex: 2 } },
      },
    ],
  },
];
