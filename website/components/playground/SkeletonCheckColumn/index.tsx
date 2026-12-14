"use client";

import type { FormEngineTheme } from "@squaredr/fieldcraft";
import { FormRenderer, SkeletonField, layouts, useEngine, type FieldRegistry } from "@squaredr/fieldcraft/react";
import { ADDRESS_FORMATS, COUNTRIES } from "@squaredr/fieldcraft/data";
import { playgroundSchema } from "@/lib/playground/field-playground";
import "./styles.css";

type Props = { title: string; skeleton: boolean; layout: "card" | "spread"; theme: FormEngineTheme };

const types = [...new Set(playgroundSchema.sections.flatMap((s) => s.questions.map((q) => q.type)))];
const data = { countries: COUNTRIES, addressFormats: ADDRESS_FORMATS };
const asSkeleton = Object.fromEntries(types.map((t) => [t, SkeletonField])) as FieldRegistry;

/** One copy of the every-field form: real fields, or every field as its skeleton. */
export function SkeletonCheckColumn({ title, skeleton, layout, theme }: Props) {
  const engine = useEngine(playgroundSchema, { telemetry: false });
  return (
    <section className="fc-pg-skcheck__column" data-kind={skeleton ? "skeleton" : "real"}>
      <h2 className="fc-pg-skcheck__heading">{title}</h2>
      <FormRenderer
        engine={engine}
        theme={theme}
        layout={layouts[layout]}
        components={skeleton ? asSkeleton : undefined}
        data={data}
      />
    </section>
  );
}
