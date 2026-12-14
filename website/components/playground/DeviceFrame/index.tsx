"use client";

import type { ComponentProps, ReactNode } from "react";
import type { FormEngine, FormEngineTheme } from "@squaredr/fieldcraft";
import { ADDRESS_FORMATS, COUNTRIES } from "@squaredr/fieldcraft/data";
import { FormRenderer } from "@squaredr/fieldcraft/react";
import { useBoxSize, type BoxSize } from "@/hooks/playground/useBoxSize";
import { DEVICE_SIZES, type Device, type Stage } from "@/lib/playground/stage";
import "./styles.css";

// The playground shows the fields with the data pack passed in (the richer tier).
const REFERENCE_DATA = { countries: COUNTRIES, addressFormats: ADDRESS_FORMATS };

type DeviceSize = { width: number; height?: number };

type Props = {
  engine: FormEngine | null;
  runId: string;
  theme: FormEngineTheme;
  stage: Stage;
  override?: { name: string; layout: ComponentProps<typeof FormRenderer>["layout"] };
  /** A device's own size in CSS pixels, or one worked out from the canvas; no height fills it. */
  sizes?: Partial<Record<Device, DeviceSize | ((room: BoxSize) => DeviceSize)>>;
  /** Shrink a device larger than the canvas to fit (default). Off: draw at 1:1, cut to the canvas. */
  scaleToFit?: boolean;
  /** More props for the renderer: slots, messages, labels. */
  rendererProps?: Omit<
    Partial<ComponentProps<typeof FormRenderer>>,
    "engine" | "theme" | "layout" | "data"
  >;
  /** Your own UI, drawn on the screen in place of the renderer. */
  children?: ReactNode;
};

export function DeviceFrame({
  engine,
  runId,
  theme,
  stage,
  override,
  sizes,
  scaleToFit = true,
  rendererProps,
  children,
}: Props) {
  const { ref, box } = useBoxSize<HTMLDivElement>();

  // Desktop fills the canvas; a tablet or phone keeps its size, scaled to fit unless told not to.
  // Nothing is drawn until the canvas is measured, so the frame never flashes at full size.
  const room = box ?? { width: 0, height: 0 };
  const custom = sizes?.[stage.device];
  const size = (typeof custom === "function" ? custom(room) : custom) ?? DEVICE_SIZES[stage.device];
  const fixed = size.width > 0;
  const clamp = fixed && !scaleToFit;
  const width = !fixed ? room.width : clamp ? Math.min(size.width, room.width) : size.width;
  const wanted = size.height ?? room.height;
  const height = !fixed ? room.height : clamp ? Math.min(wanted, room.height) : wanted;
  const scale =
    fixed && scaleToFit && box ? Math.min(1, room.width / width, room.height / height) : 1;

  return (
    <div
      ref={ref}
      className="fc-pg-device"
      data-device={stage.device}
      data-layout={override?.name ?? stage.layout}
    >
      {box && (
        <div className="fc-pg-device__fit" style={{ width: width * scale, height: height * scale }}>
          <div
            className="fc-pg-device__shell"
            style={{ width, height, transform: `scale(${scale})` }}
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
                  {children ??
                    (engine && (
                      <FormRenderer
                        key={runId}
                        {...rendererProps}
                        engine={engine}
                        theme={theme}
                        layout={override?.layout ?? stage.layout}
                        data={REFERENCE_DATA}
                      />
                    ))}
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
      )}
    </div>
  );
}
