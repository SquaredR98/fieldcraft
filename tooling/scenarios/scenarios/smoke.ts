import type { Scenario } from "../src/types";

export const smoke: Scenario = {
  id: "smoke-conversational-basics",
  title: "Conversational basics",
  description: "A required question blocks advancing until answered; back returns to it.",
  schema: {
    id: "lab-smoke",
    version: "1.0.0",
    title: "Smoke",
    submitAction: { type: "callback" },
    settings: { displayMode: "conversational" },
    sections: [
      {
        id: "about",
        title: "About you",
        questions: [
          { id: "name", type: "short_text", label: "What is your name?", required: true },
          { id: "city", type: "short_text", label: "Which city are you in?" },
        ],
      },
    ],
  },
  steps: [
    {
      do: "nextQuestion",
      note: "Name is required and empty, so the engine refuses.",
      expect: { returns: false, errorsOn: ["name"], state: { currentQuestionId: "name" } },
    },
    {
      do: "setValue",
      field: "name",
      value: "Ada",
      expect: { noErrorsOn: ["name"] },
    },
    {
      do: "nextQuestion",
      expect: { returns: true, state: { currentQuestionId: "city", canGoPrevQuestion: true } },
    },
    {
      do: "prevQuestion",
      expect: { returns: true, state: { currentQuestionId: "name", values: { name: "Ada" } } },
    },
  ],
};
