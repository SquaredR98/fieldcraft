import type { FormEngineSchema, Section } from "../../../packages/fieldcraft/src/index";
import type { Scenario, Step } from "../src/types";

// Conversational nextQuestion() leaves a section through `onExit`, exactly as
// nextSection() does. Mirrors core/__tests__/conversational-jump-rules.test.ts.

function form(id: string, sections: Section[]): FormEngineSchema {
  return {
    id: `lab-jumps-${id}`,
    version: "1.0.0",
    title: "Jump rules",
    submitAction: { type: "callback" },
    settings: { displayMode: "conversational" },
    sections,
  };
}

const plan = (onExit?: Section["onExit"], extra: Section["questions"] = []): Section => ({
  id: "plan",
  title: "Plan",
  questions: [
    { id: "name", type: "short_text", label: "Your name" },
    { id: "tier", type: "short_text", label: "Which tier?" },
    ...extra,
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
  questions: [{ id: "e1", type: "short_text", label: "Enterprise question" }],
};
const wrap: Section = {
  id: "wrap",
  title: "Wrap up",
  questions: [{ id: "w1", type: "short_text", label: "Wrap-up question" }],
};
const displayOnly = (id: string, exitTo: string): Section => ({
  id,
  title: id,
  questions: [
    {
      id: `${id}_note`,
      type: "info_block",
      label: "Note",
      config: { type: "info_block", content: "Nothing to answer here." },
    },
  ],
  onExit: { rules: [], default: exitTo },
});

const toEnterprise = {
  rules: [
    {
      condition: { field: "tier", operator: "eq" as const, value: "enterprise" },
      jumpTo: "enterprise",
    },
  ],
};

/** Answer `name`, step to `tier`, answer it. */
const toTier = (tier: string): Step[] => [
  { do: "setValue", field: "name", value: "Ada" },
  { do: "nextQuestion", expect: { returns: true, state: { currentQuestionId: "tier" } } },
  { do: "setValue", field: "tier", value: tier },
];

export const jumpRuleScenarios: Scenario[] = [
  {
    id: "jumps-no-rules",
    title: "Jumps · no rules: schema order",
    description: "Without onExit rules, leaving a section goes to the next one in order.",
    schema: form("none", [plan(), general, enterprise]),
    steps: [
      ...toTier("basic"),
      {
        do: "nextQuestion",
        expect: { returns: true, state: { currentQuestionId: "g1", currentSectionId: "general" } },
      },
    ],
  },
  {
    id: "jumps-matched-rule",
    title: "Jumps · matched rule skips a section",
    description:
      "tier = enterprise jumps from Plan straight to Enterprise, never visiting General.",
    schema: form("matched", [plan(toEnterprise), general, enterprise]),
    steps: [
      {
        do: "setValue",
        field: "tier",
        value: "enterprise",
        note: "The rule already matches, but we are mid-section.",
      },
      { do: "setValue", field: "name", value: "Ada" },
      {
        do: "nextQuestion",
        note: "Exit rules only fire when leaving the section's last question.",
        expect: { returns: true, state: { currentQuestionId: "tier", canGoNextQuestion: true } },
      },
      {
        do: "nextQuestion",
        expect: {
          returns: true,
          state: {
            currentQuestionId: "e1",
            currentSectionId: "enterprise",
            visitedSectionIds: ["plan", "enterprise"],
          },
        },
      },
    ],
  },
  {
    id: "jumps-fall-through",
    title: "Jumps · no match, no default: next section",
    description:
      "A rule that does not match, with no default, falls through to the next visible section.",
    schema: form("fall", [plan(toEnterprise), general, enterprise]),
    steps: [
      ...toTier("basic"),
      { do: "nextQuestion", expect: { returns: true, state: { currentQuestionId: "g1" } } },
    ],
  },
  {
    id: "jumps-default",
    title: "Jumps · no match uses default",
    description: "With a default of Wrap up, an unmatched rule skips General and Enterprise.",
    schema: form("default", [
      plan({ ...toEnterprise, default: "wrap" }),
      general,
      enterprise,
      wrap,
    ]),
    steps: [
      ...toTier("basic"),
      { do: "nextQuestion", expect: { returns: true, state: { currentQuestionId: "w1" } } },
    ],
  },
  {
    id: "jumps-hidden-target",
    title: "Jumps · hidden target falls back to default",
    description: "The rule matches, but Enterprise is hidden by showIf, so the default applies.",
    schema: form("hidden", [
      plan({ ...toEnterprise, default: "wrap" }),
      general,
      { ...enterprise, showIf: { field: "name", operator: "eq", value: "never" } },
      wrap,
    ]),
    steps: [
      ...toTier("enterprise"),
      { do: "nextQuestion", expect: { returns: true, state: { currentQuestionId: "w1" } } },
    ],
  },
  {
    id: "jumps-hidden-tail",
    title: "Jumps · hidden trailing question",
    description:
      "The last VISIBLE question is the exit point; a hidden one after it does not block the jump.",
    schema: form("tail", [
      plan(toEnterprise, [
        {
          id: "hidden_tail",
          type: "short_text",
          label: "Hidden",
          showIf: { field: "name", operator: "eq", value: "never" },
        },
      ]),
      general,
      enterprise,
    ]),
    steps: [
      ...toTier("enterprise"),
      { do: "nextQuestion", expect: { returns: true, state: { currentQuestionId: "e1" } } },
    ],
  },
  {
    id: "jumps-display-only-target",
    title: "Jumps · target has nothing to answer",
    description: "A jump into a display-only section passes through it to that section's own exit.",
    schema: form("interstitial", [
      plan({
        rules: [
          {
            condition: { field: "tier", operator: "eq", value: "enterprise" },
            jumpTo: "interstitial",
          },
        ],
      }),
      general,
      displayOnly("interstitial", "wrap"),
      wrap,
    ]),
    steps: [
      ...toTier("enterprise"),
      { do: "nextQuestion", expect: { returns: true, state: { currentQuestionId: "w1" } } },
    ],
  },
  {
    id: "jumps-empty-cycle",
    title: "Jumps · cycle with nothing to answer",
    description: "Display-only sections pointing at each other: the engine stops and shows Submit.",
    schema: form("cycle", [
      plan({ rules: [], default: "emptyA" }),
      displayOnly("emptyA", "emptyB"),
      displayOnly("emptyB", "emptyA"),
      general,
    ]),
    steps: [
      ...toTier("basic").slice(0, 2),
      {
        do: "setValue",
        field: "tier",
        value: "basic",
        note: "The renderer chooses Next or Submit from this flag.",
        expect: { state: { canGoNextQuestion: false } },
      },
      { do: "nextQuestion", expect: { returns: false, state: { currentQuestionId: "tier" } } },
    ],
  },
  {
    id: "jumps-backward",
    title: "Jumps · deliberate backward jump",
    description: "A Review section can send the respondent back to Plan.",
    schema: form("backward", [
      plan(),
      {
        id: "review",
        title: "Review",
        questions: [{ id: "redo", type: "short_text", label: "Start again? (yes/no)" }],
        onExit: {
          rules: [{ condition: { field: "redo", operator: "eq", value: "yes" }, jumpTo: "plan" }],
        },
      },
      wrap,
    ]),
    steps: [
      ...toTier("basic"),
      { do: "nextQuestion", expect: { returns: true, state: { currentQuestionId: "redo" } } },
      { do: "setValue", field: "redo", value: "yes" },
      {
        do: "nextQuestion",
        expect: { returns: true, state: { currentQuestionId: "name", currentSectionId: "plan" } },
      },
    ],
  },
  {
    id: "jumps-repeat-section",
    title: "Jumps · repeat the current section",
    description: "A rule may send the respondent back to the start of the section they are in.",
    schema: form("repeat", [
      plan({
        rules: [{ condition: { field: "tier", operator: "eq", value: "again" }, jumpTo: "plan" }],
      }),
      general,
    ]),
    steps: [
      ...toTier("again"),
      { do: "nextQuestion", expect: { returns: true, state: { currentQuestionId: "name" } } },
    ],
  },
  {
    id: "jumps-end-of-form",
    title: "Jumps · last question of the form",
    description:
      "On the final question there is nowhere to go: Next is refused and the flag says Submit.",
    schema: form("end", [plan()]),
    steps: [
      ...toTier("basic"),
      {
        do: "nextQuestion",
        expect: { returns: false, state: { currentQuestionId: "tier", canGoNextQuestion: false } },
      },
    ],
  },
  {
    id: "jumps-invalid-blocks",
    title: "Jumps · invalid answer blocks the exit",
    description:
      "A required question left empty refuses to leave the section, whatever the rules say.",
    schema: form("invalid", [
      {
        ...plan(toEnterprise),
        questions: [
          { id: "name", type: "short_text", label: "Your name" },
          { id: "tier", type: "short_text", label: "Which tier?", required: true },
        ],
      },
      general,
      enterprise,
    ]),
    steps: [
      { do: "nextQuestion", expect: { returns: true, state: { currentQuestionId: "tier" } } },
      {
        do: "nextQuestion",
        expect: { returns: false, errorsOn: ["tier"], state: { currentQuestionId: "tier" } },
      },
    ],
  },
];
