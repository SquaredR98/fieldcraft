import type { FormEngineSchema } from "@squaredr/fieldcraft";

// The field playground (owner, 2026-12-12): every field type in one live
// form, drawn with the spread layout, for testing fields together. A test
// keeps it in step with the registry. No network: the image is inline and
// the video points at a local path.

type Q = Record<string, unknown>;

const q = (id: string, type: string, label: string, extra: Q = {}): Q => ({
  id,
  type,
  label,
  ...extra,
});
const options = (...labels: string[]) => ({
  options: labels.map((label) => ({ value: label.toLowerCase().replace(/\W+/g, "-"), label })),
});
const cfg = (type: string, config: Q = {}) => ({ config: { type, ...config } });

const IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="120"><rect width="320" height="120" rx="12" fill="#1f6b6e"/><text x="160" y="68" fill="#fff" font-family="sans-serif" font-size="18" text-anchor="middle">image field</text></svg>',
  );

export const playgroundSchema = {
  id: "lab-field-playground",
  version: "1.0.0",
  title: "Every field",
  submitAction: { type: "callback" },
  settings: { displayMode: "classic" },
  sections: [
    {
      id: "text",
      title: "Text",
      questions: [
        q("short_text", "short_text", "Short text", { placeholder: "A line of text" }),
        q("email", "email", "Email"),
        q("phone", "phone", "Phone (starts at GB)", cfg("phone", { country: "GB" })),
        q(
          "phone_international",
          "phone_international",
          "Phone (phone_international alias)",
          cfg("phone_international", { defaultCountry: "US" }),
        ),
        q("url", "url", "Website"),
        q("legal_name", "legal_name", "Legal name"),
        q("long_text", "long_text", "Long text"),
      ],
    },
    {
      id: "numbers",
      title: "Numbers and scales",
      questions: [
        q("number", "number", "Number"),
        q("slider", "slider", "Slider", cfg("slider", { min: 0, max: 100, step: 5 })),
        q("rating", "rating", "Rating"),
        q(
          "opinion_scale",
          "opinion_scale",
          "Opinion scale",
          cfg("opinion_scale", { min: 1, max: 7, minLabel: "Disagree", maxLabel: "Agree" }),
        ),
        q("nps", "nps", "How likely are you to recommend us?"),
        q(
          "likert",
          "likert",
          "The form was easy to fill in",
          cfg("likert", {
            labels: ["Strongly disagree", "Disagree", "Neutral", "Agree", "Strongly agree"],
          }),
        ),
      ],
    },
    {
      id: "choices",
      title: "Choices",
      questions: [
        q("dropdown", "dropdown", "Dropdown", options("Alpha", "Beta", "Gamma")),
        q("country_select", "country_select", "Country"),
        q("boolean", "boolean", "Yes or no"),
        q("single_select", "single_select", "Single choice", options("Small", "Medium", "Large")),
        q("multi_select", "multi_select", "Multiple choice", options("Email", "Phone", "Post")),
        q("ranking", "ranking", "Rank these", options("Price", "Quality", "Speed")),
      ],
    },
    {
      id: "dates",
      title: "Date and time",
      questions: [
        q("date", "date", "Date"),
        q("time", "time", "Time"),
        q("date_range", "date_range", "Date range"),
        q(
          "appointment",
          "appointment",
          "Appointment",
          cfg("appointment", {
            duration: 30,
            slots: [
              { date: "2027-01-04", times: ["09:00", "09:30", "10:00"] },
              { date: "2027-01-05", times: ["14:00", "14:30"] },
            ],
          }),
        ),
      ],
    },
    {
      id: "media",
      title: "Media",
      questions: [
        q("file_upload", "file_upload", "File upload"),
        q("image_capture", "image_capture", "Photo"),
        q("signature", "signature", "Signature"),
      ],
    },
    {
      id: "advanced",
      title: "Advanced",
      questions: [
        q("address", "address", "Address"),
        q("payment", "payment", "Payment"),
        q(
          "matrix",
          "matrix",
          "Matrix",
          cfg("matrix", {
            rows: [
              { label: "Speed", value: "speed" },
              { label: "Support", value: "support" },
            ],
            columns: [
              { label: "Poor", value: "1" },
              { label: "Good", value: "2" },
              { label: "Great", value: "3" },
            ],
          }),
        ),
        q(
          "repeater",
          "repeater",
          "Repeater",
          cfg("repeater", {
            fields: [{ id: "item", type: "short_text", label: "Item" }],
            addLabel: "Add an item",
          }),
        ),
        q(
          "scoring",
          "scoring",
          "Scoring",
          cfg("scoring", {
            options: [
              { label: "Never", value: "never", score: 0 },
              { label: "Often", value: "often", score: 2 },
            ],
            showScore: true,
          }),
        ),
        q(
          "calculated",
          "calculated",
          "Calculated (number + slider)",
          cfg("calculated", { expression: "{number} + {slider}" }),
        ),
        q("hidden", "hidden", "Hidden", cfg("hidden", { defaultValue: "lab", source: "static" })),
        q(
          "consent",
          "consent",
          "Consent",
          cfg("consent", {
            text: "I agree to the terms",
            expandableText: "The full terms would go here.",
          }),
        ),
      ],
    },
    {
      id: "display",
      title: "Display",
      questions: [
        q("section_header", "section_header", "Section header"),
        q(
          "info_block",
          "info_block",
          "Info block",
          cfg("info_block", {
            content: "An **info block**, in markdown.",
            contentFormat: "markdown",
            variant: "info",
          }),
        ),
        q(
          "rich-text",
          "rich-text",
          "Rich text",
          cfg("rich-text", {
            content: "Rich text with **bold**, *italic* and a [link](#).",
            format: "markdown",
          }),
        ),
        q(
          "image",
          "image",
          "Image",
          cfg("image", { src: IMAGE, alt: "A sample image", caption: "An image field" }),
        ),
        q("video", "video", "Video", cfg("video", { src: "/lab-sample.mp4", provider: "url" })),
        q("divider", "divider", "Divider"),
        q("spacer", "spacer", "Spacer"),
        q("page_break", "page_break", "Page break"),
        q(
          "welcome-screen",
          "welcome-screen",
          "Welcome screen",
          cfg("welcome-screen", { heading: "Welcome", description: "A welcome screen field." }),
        ),
        q(
          "thank-you-screen",
          "thank-you-screen",
          "Thank-you screen",
          cfg("thank-you-screen", {
            heading: "Thank you",
            description: "A thank-you screen field.",
          }),
        ),
      ],
    },
  ],
} as unknown as FormEngineSchema;
