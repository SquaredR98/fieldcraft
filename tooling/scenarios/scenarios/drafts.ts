import type { FormEngineSchema, Section } from "../../../packages/fieldcraft/src/index";
import type { Scenario } from "../src/types";

// Drafts carry the path (2.0): a respondent leaves mid-form and comes back
// on the exact path, at the exact step. Mirrors
// packages/fieldcraft/__tests__/draft-footprint.test.ts.

const enterprise = { field: "tier", operator: "eq" as const, value: "enterprise" };

function routed(displayMode: "conversational" | "stepped"): FormEngineSchema {
  const sections: Section[] = [
    {
      id: "plan",
      title: "Plan",
      questions: [
        { id: "name", type: "short_text", label: "Your name" },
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
    id: `lab-drafts-${displayMode}`,
    version: "1.0.0",
    title: "Drafts",
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections,
  };
}

export const draftScenarios: Scenario[] = [
  {
    id: "drafts-resume-stepped",
    title: "Drafts · leave and come back (stepped)",
    description:
      "The respondent leaves on Enterprise after going back once. " +
      "Coming back puts them on the same step of the same path.",
    schema: routed("stepped"),
    steps: [
      { do: "setValue", field: "name", value: "Ada" },
      { do: "setValue", field: "tier", value: "enterprise" },
      { do: "nextSection" },
      { do: "nextSection" },
      {
        do: "prevSection",
        expect: { state: { currentSectionId: "enterprise", footprintIndex: 1 } },
      },
      { do: "saveDraft", note: "The draft stores the answers and the path." },
      {
        do: "resumeDraft",
        note: "The form starts over, then the draft restores the answers, the path and the step.",
        expect: {
          returns: true,
          state: {
            currentSectionId: "enterprise",
            footprint: ["plan", "enterprise", "end"],
            footprintIndex: 1,
            values: { name: "Ada", tier: "enterprise" },
          },
        },
      },
      {
        do: "prevSection",
        note: "Back follows the restored path to Plan, not into General.",
        expect: { state: { currentSectionId: "plan", footprintIndex: 0 } },
      },
    ],
  },
  {
    id: "drafts-resume-conversational",
    title: "Drafts · leave and come back (conversational)",
    description: "Coming back restores the exact question, not just its section.",
    schema: routed("conversational"),
    steps: [
      { do: "setValue", field: "name", value: "Ada" },
      { do: "nextQuestion" },
      { do: "setValue", field: "tier", value: "enterprise" },
      { do: "nextQuestion" },
      { do: "prevQuestion", expect: { state: { currentQuestionId: "tier" } } },
      { do: "saveDraft" },
      {
        do: "resumeDraft",
        note: "Back on “Which tier?”, with Company name still ahead on the path.",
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
        note: "Next follows the restored path.",
        expect: { state: { currentQuestionId: "e1", footprintIndex: 2 } },
      },
    ],
  },
];
