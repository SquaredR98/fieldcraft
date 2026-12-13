"use client";

import type { ComponentProps } from "react";
import type { FormEngine, FormEngineTheme } from "@squaredr/fieldcraft";
import { ADDRESS_FORMATS, COUNTRIES } from "@squaredr/fieldcraft/data";
import { FormRenderer } from "@squaredr/fieldcraft/react";
import { useFitScale } from "@/hooks/playground/useFitScale";
import { DEVICE_SIZES, type Stage } from "@/lib/playground/stage";
import "./styles.css";

// The playground shows the fields with the data pack passed in (the richer tier).
const REFERENCE_DATA = { countries: COUNTRIES, addressFormats: ADDRESS_FORMATS };

type Props = {
  engine: FormEngine | null;
  runId: string;
  theme: FormEngineTheme;
  stage: Stage;
  override?: { name: string; layout: ComponentProps<typeof FormRenderer>["layout"] };
};

export function DeviceFrame({ engine, runId, theme, stage, override }: Props) {
  const size = DEVICE_SIZES[stage.device];
  const { ref, scale } = useFitScale<HTMLDivElement>(size.width, size.height);
  const fixed = size.width > 0;

  return (
    <div ref={ref} className="fc-pg-device" data-device={stage.device} data-layout={override?.name ?? stage.layout}>
      <div
        key={stage.device}
        className="fc-pg-device__fit"
        style={fixed ? { width: size.width * scale, height: size.height * scale } : undefined}
      >
        <div
          className="fc-pg-device__shell"
          style={fixed ? { width: size.width, height: size.height, transform: `scale(${scale})` } : undefined}
        >
          <div className="fc-pg-device__glass">
            {stage.device === "desktop" && (
              <div className="fc-pg-device__bar" aria-hidden="true">
                <span className="fc-pg-device__dots">
                  <i />
                  <i />
                  <i />
                </span>
                <span className="fc-pg-device__url">forms.example.com</span>
              </div>
            )}
            {stage.device === "phone" && (
              <div className="fc-pg-device__status" aria-hidden="true">
                <span className="fc-pg-device__island" />
              </div>
            )}
            <div className="fc-pg-device__viewport">
              <section className="fc-pg-device__screen" aria-label="Form">
                {engine && (
                  <FormRenderer
                    key={runId}
                    engine={engine}
                    theme={theme}
                    layout={override?.layout ?? stage.layout}
                    data={REFERENCE_DATA}
                  />
                )}
              </section>
            </div>
            {stage.device === "phone" && (
              <div className="fc-pg-device__homebar" aria-hidden="true">
                <span className="fc-pg-device__home" />
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
