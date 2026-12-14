import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { CopyInstall } from "@/components/shared/CopyInstall";
import { CopyButton } from "@/components/shared/CodeWindow/CopyButton";
import { Segmented } from "@/components/playground/Segmented";

// Each control pushes its event to GTM's data layer.

const layer = () => (window as unknown as { dataLayer: unknown[] }).dataLayer;

beforeEach(() => {
  (window as unknown as { dataLayer: unknown[] }).dataLayer = [];
  Object.assign(navigator, { clipboard: { writeText: async () => {} } });
});

describe("site events", () => {
  it("copying the install command, once the copy succeeded", async () => {
    render(<CopyInstall command="npm i @squaredr/fieldcraft" />);
    fireEvent.click(screen.getByRole("button"));
    await waitFor(() =>
      expect(layer()).toContainEqual({ event: "copy_install", command: "npm i @squaredr/fieldcraft" }),
    );
  });

  it("copying a code block, with its label", () => {
    render(<CopyButton code="const a = 1" label="schemas/contact-form.ts" />);
    fireEvent.click(screen.getByRole("button"));
    expect(layer()).toContainEqual({ event: "copy_code", label: "schemas/contact-form.ts" });
  });

  it("switching a playground control, by button or link", () => {
    render(
      <Segmented
        label="Device"
        value="phone"
        onPick={() => {}}
        options={[
          { id: "phone", label: "Phone" },
          { id: "desktop", label: "Desktop" },
        ]}
      />,
    );
    fireEvent.click(screen.getByText("Desktop"));
    expect(layer()).toContainEqual({ event: "playground_change", control: "Device", value: "desktop" });

    render(
      <Segmented label="View" value="a" options={[{ id: "b", label: "Layouts", href: "/playground/layouts" }]} />,
    );
    fireEvent.click(screen.getByText("Layouts"));
    expect(layer()).toContainEqual({ event: "playground_change", control: "View", value: "b" });
  });
});
