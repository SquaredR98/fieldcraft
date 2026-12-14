import type { FormEngineSchema, QuestionType } from "@squaredr/fieldcraft";
import type { FieldComponent, FieldRegistry } from "./field-registry";
import { layouts, type Layout, type LayoutName } from "../layouts/layout";
import { preloadParts, type PartName } from "./lazy-parts";

// Field components load when a form needs them (REACT-17), so a form ships
// only its own fields, and heavy dependencies (the date libraries) only with
// the fields that use them. Each import() becomes its own chunk.

const loaders: Record<string, () => Promise<FieldComponent>> = {
  short_text: () => import("../components/fields/ShortTextField").then((m) => m.ShortTextField),
  long_text: () => import("../components/fields/LongTextField").then((m) => m.LongTextField),
  email: () => import("../components/fields/EmailField").then((m) => m.EmailField),
  phone: () => import("../components/fields/PhoneField").then((m) => m.PhoneField),
  // An alias of phone: one phone field.
  phone_international: () => import("../components/fields/PhoneField").then((m) => m.PhoneField),
  url: () => import("../components/fields/UrlField").then((m) => m.UrlField),
  legal_name: () => import("../components/fields/LegalNameField").then((m) => m.LegalNameField),
  number: () => import("../components/fields/NumberField").then((m) => m.NumberField),
  slider: () => import("../components/fields/SliderField").then((m) => m.SliderField),
  rating: () => import("../components/fields/RatingField").then((m) => m.RatingField),
  nps: () => import("../components/fields/NpsField").then((m) => m.NpsField),
  likert: () => import("../components/fields/LikertField").then((m) => m.LikertField),
  opinion_scale: () => import("../components/fields/OpinionScaleField").then((m) => m.OpinionScaleField),
  single_select: () => import("../components/fields/SingleSelectField").then((m) => m.SingleSelectField),
  multi_select: () => import("../components/fields/MultiSelectField").then((m) => m.MultiSelectField),
  dropdown: () => import("../components/fields/DropdownField").then((m) => m.DropdownField),
  boolean: () => import("../components/fields/BooleanField").then((m) => m.BooleanField),
  country_select: () => import("../components/fields/CountrySelectField").then((m) => m.CountrySelectField),
  ranking: () => import("../components/fields/RankingField").then((m) => m.RankingField),
  date: () => import("../components/fields/DateField").then((m) => m.DateField),
  date_range: () => import("../components/fields/DateRangeField").then((m) => m.DateRangeField),
  time: () => import("../components/fields/TimeField").then((m) => m.TimeField),
  appointment: () => import("../components/fields/AppointmentField").then((m) => m.AppointmentField),
  file_upload: () => import("../components/fields/FileUploadField").then((m) => m.FileUploadField),
  signature: () => import("../components/fields/SignatureField").then((m) => m.SignatureField),
  image_capture: () => import("../components/fields/ImageCaptureField").then((m) => m.ImageCaptureField),
  address: () => import("../components/fields/AddressField").then((m) => m.AddressField),
  payment: () => import("../components/fields/PaymentField").then((m) => m.PaymentField),
  matrix: () => import("../components/fields/MatrixField").then((m) => m.MatrixField),
  repeater: () => import("../components/fields/RepeaterField").then((m) => m.RepeaterField),
  calculated: () => import("../components/fields/CalculatedField").then((m) => m.CalculatedField),
  hidden: () => import("../components/fields/HiddenField").then((m) => m.HiddenField),
  scoring: () => import("../components/fields/ScoringField").then((m) => m.ScoringField),
  consent: () => import("../components/fields/ConsentField").then((m) => m.ConsentField),
  info_block: () => import("../components/fields/InfoBlockField").then((m) => m.InfoBlockField),
  section_header: () => import("../components/fields/SectionHeaderField").then((m) => m.SectionHeaderField),
  page_break: () => import("../components/fields/PageBreakField").then((m) => m.PageBreakField),
  "welcome-screen": () => import("../components/fields/WelcomeScreenField").then((m) => m.WelcomeScreenField),
  "thank-you-screen": () => import("../components/fields/ThankYouScreenField").then((m) => m.ThankYouScreenField),
  "rich-text": () => import("../components/fields/RichTextField").then((m) => m.RichTextField),
  image: () => import("../components/fields/ImageField").then((m) => m.ImageField),
  video: () => import("../components/fields/VideoField").then((m) => m.VideoField),
  divider: () => import("../components/fields/DividerField").then((m) => m.DividerField),
  spacer: () => import("../components/fields/SpacerField").then((m) => m.SpacerField),
};

const loaded = new Map<string, FieldComponent>();
const pending = new Map<string, Promise<FieldComponent | undefined>>();

/** Whether a type is one of the built-in fields that load on demand. */
export function hasFieldLoader(type: string): boolean {
  return type in loaders;
}

/** Whether a built-in type's component is loaded (and renders at once). */
export function isFieldLoaded(type: string): boolean {
  return loaded.has(type);
}

/** The loaded built-in components, as a registry. */
export function loadedFields(): FieldRegistry {
  return Object.fromEntries(loaded) as FieldRegistry;
}

/** Load one built-in type. Unknown types resolve to undefined. */
export function loadField(type: string): Promise<FieldComponent | undefined> {
  const done = loaded.get(type);
  if (done) return Promise.resolve(done);
  const load = loaders[type];
  if (!load) return Promise.resolve(undefined);
  let promise = pending.get(type);
  if (!promise) {
    promise = load().then(
      (component) => {
        loaded.set(type, component);
        pending.delete(type);
        return component;
      },
      (error: unknown) => {
        // Forget the failure, so Retry fetches again.
        pending.delete(type);
        throw error;
      },
    );
    pending.set(type, promise);
  }
  return promise;
}

/** Every field type a schema names. */
export function typesIn(schema: FormEngineSchema): string[] {
  const types = new Set<string>();
  for (const section of schema.sections) {
    for (const question of section.questions) types.add(question.type);
  }
  return [...types];
}

/**
 * Load what a form needs ahead of time, so it renders at once: for server
 * rendering, or to warm a form before it opens. Pass a schema (with the
 * layout it is drawn in, for the layout's own pieces), a list of types, or
 * "all" (every field and every piece).
 */
export async function preloadFields(
  what: FormEngineSchema | QuestionType[] | string[] | "all",
  options: { layout?: LayoutName | Partial<Layout> } = {},
): Promise<void> {
  const types =
    what === "all" ? Object.keys(loaders) : Array.isArray(what) ? what : typesIn(what);
  const parts: PartName[] | "all" =
    what === "all" ? "all" : Array.isArray(what) ? [] : partsFor(what, options.layout);
  await Promise.all([...types.map(loadField), preloadParts(parts)]);
}

/** The renderer's own pieces a schema drawn in a layout uses. */
function partsFor(schema: FormEngineSchema, layout: LayoutName | Partial<Layout> | undefined): PartName[] {
  const frame: Partial<Layout> = typeof layout === "string" ? layouts[layout] : (layout ?? {});
  const mode = schema.settings?.displayMode ?? "stepped";
  const parts: PartName[] = [];
  if (mode === "conversational") parts.push("conversational");
  if (frame.shell === "stepper") parts.push("stepper");
  if (frame.shell === "split") parts.push("split");
  if (frame.header === "chapters" && mode !== "classic") parts.push("chapters");
  if (schema.settings?.review) parts.push("review");
  return parts;
}

/** Clears the loaded components. Testing only. */
export function __resetLoadedFields(): void {
  loaded.clear();
  pending.clear();
}
