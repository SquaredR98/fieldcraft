import type { ComponentType } from "react";
import type { FormEngineSchema, FormResponse } from "@squaredr/fieldcraft";
import {
  Form,
  FormDialog,
  FormRenderer,
  useEngine,
  useField,
  type FieldProps,
} from "@squaredr/fieldcraft/react";
import { ADDRESS_FORMATS, COUNTRIES } from "@squaredr/fieldcraft/data";
import { contactForm } from "@squaredr/fieldcraft/templates";

type Props = { onDone: (value: unknown) => void };
const done = (onDone: Props["onDone"]) => async (response: FormResponse) => onDone(response.values);

const text = (id: string, label: string, required = false) => ({ id, type: "short_text" as const, label, required });

const reviewSchema = {
  id: "review",
  version: "1.0.0",
  title: "Order",
  submitAction: { type: "callback" },
  settings: { displayMode: "stepped", review: true },
  sections: [
    { id: "you", title: "About you", questions: [text("name", "Full name", true)] },
    {
      id: "delivery",
      title: "Delivery",
      questions: [
        {
          id: "speed",
          type: "single_select",
          label: "Speed",
          options: [
            { value: "std", label: "Standard" },
            { value: "exp", label: "Express" },
          ],
        },
      ],
    },
  ],
} as unknown as FormEngineSchema;

const addressSchema = {
  id: "address",
  version: "1.0.0",
  title: "Address",
  submitAction: { type: "callback" },
  settings: { displayMode: "classic" },
  sections: [
    {
      id: "s",
      title: "Where",
      questions: [{ id: "home", type: "address", label: "Home address", config: { type: "address", defaultCountry: "IN" } }],
    },
  ],
} as unknown as FormEngineSchema;

const customSchema = {
  id: "custom",
  version: "1.0.0",
  title: "Custom",
  submitAction: { type: "callback" },
  settings: { displayMode: "classic" },
  sections: [{ id: "s", title: "You", questions: [text("nick", "Nickname", true)] }],
} as unknown as FormEngineSchema;

/** A hand-built field: useField(id) takes the form's engine. */
function MyText({ field }: FieldProps) {
  const f = useField(field.id);
  return (
    <div data-testid="my-text">
      <label {...f.labelProps}>{f.label}</label>
      <input {...f.inputProps} value={(f.value as string) ?? ""} onChange={(e) => f.setValue(e.target.value)} />
      {f.error && <p {...f.errorProps}>{f.error}</p>}
    </div>
  );
}

/** Holding the engine: useEngine + FormRenderer, with a custom field and German text. */
function CustomForm({ onDone }: Props) {
  const engine = useEngine(customSchema, { telemetry: false, onSubmit: done(onDone) });
  return (
    <FormRenderer engine={engine} components={{ short_text: MyText }} messages={{ "nav.submit": "Absenden" }} />
  );
}

export const forms: Record<string, ComponentType<Props>> = {
  template: ({ onDone }) => <Form schema={contactForm.schema} telemetry={false} onSubmit={done(onDone)} />,
  review: ({ onDone }) => (
    <Form schema={reviewSchema} telemetry={false} layout="stepper" onSubmit={done(onDone)} />
  ),
  address: ({ onDone }) => (
    <Form
      schema={addressSchema}
      telemetry={false}
      data={{ countries: COUNTRIES, addressFormats: ADDRESS_FORMATS }}
      onSubmit={done(onDone)}
    />
  ),
  custom: CustomForm,
  dialog: ({ onDone }) => (
    <FormDialog open onOpenChange={() => {}} title="Quick add">
      <Form schema={customSchema} telemetry={false} layout="dialog" onSubmit={done(onDone)} />
    </FormDialog>
  ),
};
