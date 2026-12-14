// Compiles only: every engine-side subpath resolves, with its types, under the
// strictest module setting (NodeNext), with the library's own .d.ts checked.
import { createEngine, compile, validateSchema, type FormEngineSchema, type FormState } from "@squaredr/fieldcraft";
import { createFlowEngine } from "@squaredr/fieldcraft/lean";
import { ADDRESS_FORMATS, COUNTRIES, TIMEZONES, type AddressFormat, type Country } from "@squaredr/fieldcraft/data";
import { allTemplates, contactForm, type Template } from "@squaredr/fieldcraft/templates";
import { createWebhookAdapter } from "@squaredr/fieldcraft/adapters/webhook";

const schema: FormEngineSchema = contactForm.schema;
const engine = createEngine(validateSchema(schema), { telemetry: false });
const state: FormState = engine.getState();
const step: number = state.stepNumber;
const { flow } = compile(schema);
const lean = createFlowEngine({ flow }, { telemetry: false });
const firstCountry: Country | undefined = COUNTRIES[0];
const us: AddressFormat | undefined = ADDRESS_FORMATS.US;
const templates: Template[] = allTemplates;
// The Postgres and Supabase adapters are left out: their types need their
// database clients, which an engine-only install does not have.
const webhook = createWebhookAdapter({ url: "https://example.com/hook", secret: "s" });

export { step, lean, firstCountry, us, templates, webhook, TIMEZONES };
