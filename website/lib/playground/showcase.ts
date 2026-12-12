import type { Scenario } from "@squaredr/fieldcraft-scenarios";

const checkoutSchema = {
  id: "showcase-checkout",
  version: "1.0.0",
  title: "Checkout",
  submitAction: { type: "callback" },
  settings: { displayMode: "stepped" },
  sections: [
    {
      id: "about",
      title: "About you",
      questions: [
        { id: "name", type: "short_text", label: "Full name", required: true },
        { id: "email", type: "email", label: "Work email" },
        { id: "country", type: "country_select", label: "Country" },
        {
          id: "heard",
          type: "dropdown",
          label: "How did you hear about us?",
          options: [
            { value: "search", label: "Search" },
            { value: "friend", label: "A friend" },
            { value: "event", label: "An event" },
          ],
        },
      ],
    },
    {
      id: "order",
      title: "Buying for",
      questions: [
        {
          id: "buyer",
          type: "single_select",
          label: "Who is this order for?",
          required: true,
          options: [
            { value: "self", label: "Myself" },
            { value: "business", label: "My business" },
          ],
        },
      ],
    },
    {
      id: "company",
      title: "Company",
      showIf: { field: "buyer", operator: "eq", value: "business" },
      questions: [
        { id: "company", type: "short_text", label: "Company name", required: true },
        {
          id: "team_size",
          type: "single_select",
          label: "Team size",
          options: [
            { value: "1-10", label: "1–10" },
            { value: "11-50", label: "11–50" },
            { value: "51-250", label: "51–250" },
          ],
        },
      ],
    },
    {
      id: "review",
      title: "Review",
      questions: [{ id: "notes", type: "long_text", label: "Anything we should know?" }],
    },
  ],
} as unknown as Scenario["schema"];

export const checkout: Scenario = {
  id: "showcase-checkout",
  title: "Showcase · Checkout",
  description:
    "A step that appears by answer. Choose “My business” and Company joins the path; choose “Myself” and it leaves, with its answers held but not sent.",
  schema: checkoutSchema,
  steps: [],
};

export const showcase: Scenario[] = [checkout];
