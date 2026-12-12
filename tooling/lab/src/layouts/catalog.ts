import type { FormEngineSchema } from "@squaredr/fieldcraft";
import type { Layout } from "@squaredr/fieldcraft/react";
import { playgroundSchema } from "./playground";

// The layouts route: every planned layout, what it is for, and real forms to
// judge it by. Each use case is a valid schema, so it is also the fixture the
// layout gets built against. Source: fieldcraft-pro/.plan/specs/active/react-layouts.md.

export type UseCase = {
  id: string;
  title: string;
  /** Who fills it in, and where. */
  context: string;
  /** Why this layout suits it. */
  why: string;
  /** A variant of the layout's wireframe, where the layout has one. */
  sketch?: "drawer";
  /** Layout values this use case changes on top of its preset (live layouts only). */
  layout?: Partial<Layout>;
  schema: FormEngineSchema;
};

export type LayoutEntry = {
  id: string;
  name: string;
  /** Built: the live renderer draws it. Planned: a wireframe stands in. */
  status: "built" | "planned";
  milestone: string;
  /** The display mode it pairs with most naturally. */
  flow: "classic" | "stepped" | "conversational" | "any";
  summary: string;
  frame: string[];
  useCases: UseCase[];
};

type Q = Record<string, unknown>;

const q = (id: string, type: string, label: string, extra: Q = {}): Q => ({
  id,
  type,
  label,
  ...extra,
});
const opts = (...labels: string[]) => ({
  options: labels.map((label) => ({
    value: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    label,
  })),
});
const section = (id: string, title: string, questions: Q[], description?: string) => ({
  id,
  title,
  ...(description && { description }),
  questions,
});

function form(
  id: string,
  title: string,
  displayMode: "classic" | "stepped" | "conversational",
  sections: ReturnType<typeof section>[],
): FormEngineSchema {
  return {
    id,
    version: "1.0.0",
    title,
    submitAction: { type: "callback" },
    settings: { displayMode },
    sections,
  } as unknown as FormEngineSchema;
}

export const LAYOUTS: LayoutEntry[] = [
  {
    id: "card",
    name: "Card",
    status: "built",
    milestone: "L1",
    flow: "stepped",
    summary: "The 1.x layout: a centred card, progress on top, Back and Next under the fields.",
    frame: ["Centred, readable width", "Progress bar above the step", "Navigation under the step"],
    useCases: [
      {
        id: "newsletter",
        title: "Newsletter signup",
        context: "A visitor on a blog post, one short screen.",
        why: "Three fields need no frame; a card keeps them together and readable.",
        schema: form("uc-newsletter", "Newsletter", "classic", [
          section("signup", "Get the weekly issue", [
            q("name", "short_text", "First name", { layout: { width: "half" } }),
            q("email", "email", "Email", { required: true, layout: { width: "half" } }),
            q("consent", "consent", "I agree to receive the newsletter", { required: true }),
          ]),
        ]),
      },
      {
        id: "feedback",
        title: "Customer feedback",
        context: "A customer after a support ticket closes, from an email link.",
        why: "Two short steps; progress shows how little is left.",
        schema: form("uc-feedback", "Feedback", "stepped", [
          section("score", "How did we do?", [
            q("nps", "nps", "How likely are you to recommend us?", { required: true }),
          ]),
          section("detail", "Tell us more", [
            q("comment", "long_text", "What could we do better?"),
          ]),
        ]),
      },
      {
        id: "job",
        title: "Job application",
        context: "A candidate on a careers page, desktop or phone.",
        why: "A few sections of mixed fields; the card's narrow width suits long reading.",
        schema: form("uc-job", "Apply", "stepped", [
          section("you", "About you", [
            q("name", "short_text", "Full name", { required: true }),
            q("email", "email", "Email", { required: true, layout: { width: "half" } }),
            q("phone", "phone", "Phone", { layout: { width: "half" } }),
          ]),
          section("work", "Your work", [
            q("cv", "file_upload", "CV", { required: true }),
            q("cover", "long_text", "Why this role?"),
          ]),
        ]),
      },
    ],
  },
  {
    id: "spread",
    name: "Spread",
    status: "built",
    milestone: "L2",
    flow: "classic",
    summary: "Full width, every section on one screen, fields placed in a 12-column grid.",
    frame: [
      "Fields fill rows in responsive columns (1–4, by width)",
      "Section titles compact or hidden",
      "No progress; a sticky Save bar",
    ],
    useCases: [
      {
        id: "crm",
        title: "CRM: edit a contact",
        context: "Sales staff updating a record between calls, on a wide screen.",
        why: "Dense data entry: short fields share rows in equal columns, notes full width.",
        schema: form("uc-crm", "Contact", "classic", [
          section("person", "Person", [
            q("first", "short_text", "First name", { required: true }),
            q("last", "short_text", "Last name", { required: true }),
            q("title", "short_text", "Job title"),
            q("email", "email", "Email"),
            q("phone", "phone", "Phone", { config: { type: "phone", country: "GB" } }),
            q("country", "country_select", "Country"),
          ]),
          section("deal", "Deal", [
            q("stage", "dropdown", "Stage", opts("Lead", "Qualified", "Proposal", "Won", "Lost")),
            q("value", "number", "Value"),
            q("close", "date", "Expected close"),
            q("notes", "long_text", "Notes"),
          ]),
        ]),
      },
      {
        id: "settings",
        title: "Admin settings",
        context: "An account owner changing workspace settings.",
        why: "Many independent settings on one page; nothing to step through.",
        schema: form("uc-settings", "Settings", "classic", [
          section("workspace", "Workspace", [
            q("org", "short_text", "Organisation name", { required: true }),
            q("site", "url", "Website"),
            q(
              "zone",
              "dropdown",
              "Time zone",
              opts("UTC", "Europe/London", "America/New_York", "Asia/Kolkata"),
            ),
          ]),
          section("alerts", "Notifications", [
            q("daily", "boolean", "Daily summary email"),
            q("mentions", "boolean", "Email me when mentioned"),
          ]),
        ]),
      },
      {
        id: "claims-desk",
        title: "Claims back-office entry",
        context: "An adjuster keying in a paper claim.",
        why: "Speed over guidance: labels beside one column of fields, tab straight through.",
        layout: { labels: "side", placement: "stack" },
        schema: form("uc-claims-desk", "Claim entry", "classic", [
          section("claim", "Claim", [
            q("ref", "short_text", "Claim number", { required: true }),
            q("date", "date", "Date of loss", { required: true }),
            q("amount", "number", "Amount claimed"),
            q("status", "dropdown", "Status", opts("New", "In review", "Approved", "Declined")),
            q("desc", "long_text", "What happened"),
          ]),
        ]),
      },
      {
        id: "every-field",
        title: "Every field",
        context: "A developer checking every field type, live, in one form.",
        why: "One wide screen shows them all side by side; the panel shows what each stores.",
        schema: playgroundSchema,
      },
    ],
  },
  {
    id: "app-shell",
    name: "App shell",
    status: "planned",
    milestone: "L3",
    flow: "stepped",
    summary:
      "A fixed header and a fixed footer holding the main button; the body scrolls between them.",
    frame: [
      "Header: title and progress, always visible",
      "Footer: the primary CTA within thumb reach",
      "Mobile first, safe-area aware",
    ],
    useCases: [
      {
        id: "checkout",
        title: "Mobile checkout",
        context: "A shopper on a phone, one hand.",
        why: "The Pay button must never scroll away.",
        schema: form("uc-checkout", "Checkout", "stepped", [
          section("ship", "Delivery", [
            q("address", "address", "Delivery address", { required: true }),
            q("speed", "single_select", "Delivery speed", {
              required: true,
              ...opts("Standard", "Express", "Next day"),
            }),
          ]),
          section("pay", "Payment", [q("card", "payment", "Card details", { required: true })]),
        ]),
      },
      {
        id: "booking",
        title: "Appointment booking",
        context: "A client booking from a link in an app.",
        why: "Short steps with a fixed Next; the header shows where they are.",
        schema: form("uc-booking", "Book", "stepped", [
          section("what", "Service", [
            q("service", "single_select", "What do you need?", {
              required: true,
              ...opts("Consultation", "Follow-up", "Check-up"),
            }),
          ]),
          section("when", "Time", [
            q("day", "date", "Day", { required: true }),
            q("time", "time", "Time", { required: true }),
          ]),
          section("who", "Your details", [
            q("name", "short_text", "Name", { required: true }),
            q("phone", "phone", "Phone", { required: true }),
          ]),
        ]),
      },
    ],
  },
  {
    id: "focus",
    name: "Focus",
    status: "planned",
    milestone: "L4",
    flow: "conversational",
    summary: "One question fills the screen; the section stays pinned above while questions move.",
    frame: [
      "Large tap targets, auto-advance on choices",
      "Chapter progress (Part 1 of 3)",
      "Screens that ask nothing: chapter cards, results",
    ],
    useCases: [
      {
        id: "intake",
        title: "Telehealth intake",
        context: "A patient on a phone, before a consultation.",
        why: "One calm question at a time; the chapter keeps them oriented.",
        schema: form("uc-intake", "Intake", "conversational", [
          section("about", "About you", [
            q("sex", "single_select", "Sex assigned at birth", {
              required: true,
              ...opts("Female", "Male", "Prefer not to say"),
            }),
            q("age", "number", "How old are you?", { required: true }),
          ]),
          section("symptoms", "Your symptoms", [
            q("which", "multi_select", "What are you experiencing?", {
              required: true,
              ...opts("Hair thinning", "Itchy scalp", "Shedding", "Other"),
            }),
            q(
              "since",
              "single_select",
              "How long for?",
              opts("Under 3 months", "3 to 12 months", "Over a year"),
            ),
            q("photo", "image_capture", "A photo of the area"),
          ]),
          section("contact", "Your account", [
            q("email", "email", "Email for your results", { required: true }),
          ]),
        ]),
      },
      {
        id: "quiz",
        title: "Product-match quiz",
        context: "A visitor from an ad, deciding whether to buy.",
        why: "Momentum matters; each tap moves on.",
        schema: form("uc-quiz", "Quiz", "conversational", [
          section("quiz", "Find your fit", [
            q(
              "goal",
              "single_select",
              "What is your goal?",
              opts("Sleep better", "More energy", "Less stress"),
            ),
            q(
              "routine",
              "single_select",
              "How busy are your mornings?",
              opts("Calm", "Busy", "Chaos"),
            ),
            q("email", "email", "Where should we send your match?"),
          ]),
        ]),
      },
      {
        id: "pulse",
        title: "NPS pulse",
        context: "A user inside a product, two questions.",
        why: "Fast, one thing at a time, nothing else on screen.",
        schema: form("uc-pulse", "Pulse", "conversational", [
          section("pulse", "Quick question", [
            q("nps", "nps", "How likely are you to recommend us?", { required: true }),
            q("why", "long_text", "What is the main reason?"),
          ]),
        ]),
      },
    ],
  },
  {
    id: "split",
    name: "Split",
    status: "planned",
    milestone: "L5",
    flow: "stepped",
    summary:
      "A static pane on the left (context, illustration or the section list); fields on the right.",
    frame: ["Context stays visible while fields change", "Stacks on mobile"],
    useCases: [
      {
        id: "onboarding",
        title: "SaaS onboarding",
        context: "A new user, right after signup.",
        why: "The left pane explains why each answer matters.",
        schema: form("uc-onboarding", "Welcome", "stepped", [
          section(
            "team",
            "Your team",
            [
              q("workspace", "short_text", "Workspace name", { required: true }),
              q(
                "size",
                "single_select",
                "Team size",
                opts("Just me", "2 to 10", "11 to 50", "50+"),
              ),
            ],
            "We set up your workspace to match how you work.",
          ),
          section(
            "goals",
            "Your goals",
            [
              q(
                "goals",
                "multi_select",
                "What do you want to do first?",
                opts("Collect responses", "Build forms", "Invite my team"),
              ),
            ],
            "This picks what you see first. You can change it later.",
          ),
        ]),
      },
      {
        id: "mortgage",
        title: "Mortgage pre-approval",
        context: "A buyer on a laptop, careful and slow.",
        why: "A long intake; the section list on the left shows the whole journey.",
        schema: form("uc-mortgage", "Pre-approval", "stepped", [
          section(
            "income",
            "Income",
            [
              q(
                "employment",
                "single_select",
                "Employment",
                opts("Employed", "Self-employed", "Retired"),
              ),
              q("salary", "number", "Annual income", { required: true }),
            ],
            "Before tax, from all sources.",
          ),
          section(
            "property",
            "Property",
            [
              q("price", "number", "Purchase price", { required: true }),
              q("deposit", "number", "Deposit", { required: true }),
            ],
            "An estimate is fine.",
          ),
        ]),
      },
    ],
  },
  {
    id: "stepper",
    name: "Stepper",
    status: "planned",
    milestone: "L5",
    flow: "stepped",
    summary: "Each step listed with its status, from the respondent's path; content on the right.",
    frame: [
      "Done, current, ahead, abandoned, locked",
      "A step is clickable only when the engine allows it",
      "Collapses to a top row on mobile",
    ],
    useCases: [
      {
        id: "claim",
        title: "Insurance claim",
        context: "A policyholder after an incident, may stop and resume.",
        why: "Long and branching; the list shows what is done and what remains.",
        schema: form("uc-claim", "Claim", "stepped", [
          section("policy", "Policy", [
            q("number", "short_text", "Policy number", { required: true }),
          ]),
          section("incident", "Incident", [
            q("when", "date", "When did it happen?", { required: true }),
            q("what", "long_text", "What happened?", { required: true }),
          ]),
          section("evidence", "Evidence", [q("photos", "file_upload", "Photos or receipts")]),
          section("payout", "Payout", [
            q("account", "short_text", "Account for payment", { required: true }),
          ]),
        ]),
      },
      {
        id: "kyc",
        title: "Business verification",
        context: "A finance lead onboarding their company.",
        why: "Several distinct stages; jumping back to fix one must be safe.",
        schema: form("uc-kyc", "Verify", "stepped", [
          section("company", "Company", [
            q("legal", "short_text", "Registered name", { required: true }),
            q("reg", "short_text", "Registration number", { required: true }),
          ]),
          section("people", "Directors", [
            q("director", "legal_name", "Director's name", { required: true }),
          ]),
          section("docs", "Documents", [
            q("certificate", "file_upload", "Certificate of incorporation", { required: true }),
          ]),
        ]),
      },
    ],
  },
  {
    id: "embed",
    name: "Embed",
    status: "planned",
    milestone: "L6",
    flow: "any",
    summary: "No chrome at all: no card, no landmarks. The host page frames it.",
    frame: ["Inherits the host page's width and rhythm", "Adds no landmarks of its own"],
    useCases: [
      {
        id: "contact",
        title: "Contact form on a marketing page",
        context: "A visitor reading a landing page.",
        why: "It has to look like part of the page, not a widget dropped in.",
        schema: form("uc-contact", "Contact", "classic", [
          section("contact", "Contact", [
            q("name", "short_text", "Name", { required: true }),
            q("email", "email", "Email", { required: true }),
            q("message", "long_text", "Message", { required: true }),
          ]),
        ]),
      },
      {
        id: "widget",
        title: "In-app feedback",
        context: "A user inside a product, in a side panel.",
        why: "The panel is the frame; the form adds nothing around itself.",
        schema: form("uc-widget", "Feedback", "classic", [
          section("feedback", "Feedback", [
            q("rating", "rating", "How is this page?"),
            q("comment", "long_text", "Anything to add?"),
          ]),
        ]),
      },
    ],
  },
  {
    id: "dialog",
    name: "Dialog / drawer",
    status: "planned",
    milestone: "L6",
    flow: "any",
    summary: "The app shell inside a modal or side sheet, with the CTA pinned at its foot.",
    frame: ["Focus trapped inside, Escape closes", "Footer CTA always visible"],
    useCases: [
      {
        id: "demo",
        title: "Request a demo",
        context: "A visitor clicking a button in the site header.",
        why: "Short, interrupts nothing, returns them where they were.",
        schema: form("uc-demo", "Request a demo", "classic", [
          section("demo", "Request a demo", [
            q("name", "short_text", "Name", { required: true }),
            q("email", "email", "Work email", { required: true }),
            q("size", "dropdown", "Company size", opts("1 to 10", "11 to 100", "100+")),
          ]),
        ]),
      },
      {
        id: "quick-add",
        title: "Quick-add a record",
        context: "Staff adding an item from a list view.",
        why: "A drawer keeps the list visible behind it.",
        sketch: "drawer",
        schema: form("uc-quick-add", "New task", "classic", [
          section("task", "New task", [
            q("title", "short_text", "Title", { required: true }),
            q("due", "date", "Due"),
            q("owner", "dropdown", "Owner", opts("Me", "Ana", "Sam")),
          ]),
        ]),
      },
    ],
  },
  {
    id: "review",
    name: "Review step",
    status: "planned",
    milestone: "L6",
    flow: "any",
    summary: "Not a frame but a step any layout can add: every answer, with Edit, before Submit.",
    frame: ["Edit opens only steps the respondent can reach", "Submit only from here"],
    useCases: [
      {
        id: "loan",
        title: "Loan application",
        context: "An applicant about to submit a binding request.",
        why: "Mistakes are costly; a last look before committing.",
        schema: form("uc-loan", "Loan", "stepped", [
          section("amount", "Loan", [
            q("amount", "number", "Amount", { required: true }),
            q("term", "single_select", "Term", opts("12 months", "24 months", "36 months")),
          ]),
          section("you", "You", [
            q("name", "short_text", "Full name", { required: true }),
            q("income", "number", "Monthly income", { required: true }),
          ]),
        ]),
      },
      {
        id: "intake-review",
        title: "Clinical intake summary",
        context: "A patient confirming answers a clinician will rely on.",
        why: "They must see exactly what will be read.",
        schema: form("uc-intake-review", "Check your answers", "stepped", [
          section("history", "History", [
            q(
              "conditions",
              "multi_select",
              "Existing conditions",
              opts("None", "Asthma", "Diabetes", "Other"),
            ),
            q("meds", "long_text", "Current medication"),
          ]),
          section("consent", "Consent", [
            q("agree", "consent", "I confirm my answers are accurate", { required: true }),
          ]),
        ]),
      },
    ],
  },
];
