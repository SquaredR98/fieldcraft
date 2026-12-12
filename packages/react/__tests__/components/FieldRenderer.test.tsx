import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { FieldRenderer } from "../../src/components/FieldRenderer";
import type { Question } from "@squaredr/fieldcraft";
import type { FieldRegistry, FieldProps } from "../../src/registry/field-registry";

const MockComponent = (props: FieldProps) => (
  <div data-testid="mock-field">{props.field.label}</div>
);

function makeProps(overrides?: Partial<Parameters<typeof FieldRenderer>[0]>) {
  return {
    field: {
      id: "name",
      type: "short_text",
      label: "Full Name",
    } as Question,
    value: "",
    error: undefined,
    touched: false,
    disabled: false,
    readonly: false,
    onChange: vi.fn(),
    onBlur: vi.fn(),
    onFocus: vi.fn(),
    theme: {},
    registry: { short_text: MockComponent } as FieldRegistry,
    ...overrides,
  };
}

describe("FieldRenderer", () => {
  it("renders the registered component for the field type", () => {
    render(<FieldRenderer {...makeProps()} />);
    expect(screen.getByTestId("mock-field")).toHaveTextContent("Full Name");
  });

  // Was: asserted a role="alert" box naming the type. That box is now
  // development-only and no longer an alert — a respondent should never be
  // interrupted with an internal type name. Production behaviour is covered
  // in __tests__/unsupported-field.test.tsx.
  it("shows a development notice for an unsupported field type", () => {
    const { container } = render(
      <FieldRenderer
        {...makeProps({
          field: { id: "x", type: "unknown_type" as any, label: "X" } as Question,
          registry: {},
        })}
      />,
    );
    const notice = container.querySelector("[data-fc-unsupported]");
    expect(notice).not.toBeNull();
    expect(notice?.getAttribute("data-fc-unsupported")).toBe("unknown_type");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("sets data-field-id attribute on wrapper", () => {
    const { container } = render(<FieldRenderer {...makeProps()} />);
    expect(container.querySelector('[data-field-id="name"]')).toBeInTheDocument();
  });

  it("applies w-full by default", () => {
    const { container } = render(<FieldRenderer {...makeProps()} />);
    const wrapper = container.querySelector('[data-field-id="name"]');
    expect(wrapper?.className).toContain("w-full");
  });

  // 2.0: width comes from the section's 12-column grid (L1.3). 1.x put
  // w-1/2 / w-1/3 on a stacked field, so two "half" fields never shared a row.
  it("takes its width from the grid variables it is given, not width classes", () => {
    const { container } = render(
      <FieldRenderer
        {...makeProps({
          field: {
            id: "name",
            type: "short_text",
            label: "Name",
            layout: { width: "half" },
          } as Question,
        })}
        placement={{ "--fc-span": "6" }}
      />,
    );
    const wrapper = container.querySelector<HTMLElement>('[data-field-id="name"]')!;
    expect(wrapper.style.getPropertyValue("--fc-span")).toBe("6");
    expect(wrapper.className).not.toMatch(/w-1\/[23]/);
  });

  it("passes fieldValues to the component", () => {
    const SpyComponent = vi.fn(() => <div>spy</div>) as any;
    render(
      <FieldRenderer
        {...makeProps({
          registry: { short_text: SpyComponent } as FieldRegistry,
          fieldValues: { name: "Jane", age: 30 },
        })}
      />,
    );
    const passedProps = SpyComponent.mock.calls[0][0];
    expect(passedProps.fieldValues).toEqual({ name: "Jane", age: 30 });
  });

  it("passes customProps from field to component", () => {
    const SpyComponent = vi.fn(() => <div>spy</div>) as any;
    render(
      <FieldRenderer
        {...makeProps({
          field: {
            id: "name",
            type: "short_text",
            label: "Name",
            customProps: { maxChars: 100 },
          } as Question,
          registry: { short_text: SpyComponent } as FieldRegistry,
        })}
      />,
    );
    const passedProps = SpyComponent.mock.calls[0][0];
    expect(passedProps.customProps).toEqual({ maxChars: 100 });
  });
});
