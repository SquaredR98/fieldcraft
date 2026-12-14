import { describe, it, expect, vi } from "vitest";
import { StrictMode, useRef } from "react";
import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react";
import {
  compile,
  createEngine,
  createFlowEngine,
  type ContentPack,
  type FormEngine,
  type FormEngineSchema,
} from "@squaredr/fieldcraft";
import {
  Form,
  FormEngineRenderer,
  FormRenderer,
  useEngine,
  useEngineState,
  useFormEngine,
} from "../../src";

// 2.0: the caller holds the engine. <FormRenderer engine> draws an engine it
// is given — full or lean — and hands out the real object, never a wrapper.
// <Form schema> (same as the 1.x <FormEngineRenderer>) is the one-liner.

const schema = {
  id: "own",
  version: "1.0.0",
  title: "Own",
  submitAction: { type: "callback" },
  settings: { displayMode: "stepped" },
  sections: [
    {
      id: "s1",
      title: "One",
      questions: [
        { id: "name", type: "short_text", label: "Your name" },
        { id: "city", type: "short_text", label: "Your city" },
      ],
    },
    { id: "s2", title: "Two", questions: [{ id: "done", type: "short_text", label: "Done?" }] },
  ],
} as unknown as FormEngineSchema;

const telemetry = false;

describe("<FormRenderer engine>", () => {
  it("draws an engine created outside it, and follows it", () => {
    const engine = createEngine(schema, { telemetry });
    render(<FormRenderer engine={engine} />);

    act(() => engine.setValue("name", "Ada"));

    expect(screen.getByLabelText("Your name")).toHaveValue("Ada");
  });

  it("onReady hands over the very same engine, with every 2.0 method", () => {
    const engine = createEngine(schema, { telemetry });
    const onReady = vi.fn();
    render(<FormRenderer engine={engine} onReady={onReady} />);

    expect(onReady).toHaveBeenCalledWith(engine);
    expect(typeof onReady.mock.calls[0][0].goToStep).toBe("function");
  });

  it("can be driven from outside: the engine is shared, not owned", () => {
    function Page() {
      const engine = useEngine(schema, { telemetry });
      return (
        <>
          <FormRenderer engine={engine} hideNavigation />
          <button type="button" onClick={() => engine.nextSection()}>
            My own next
          </button>
        </>
      );
    }
    render(<Page />);

    fireEvent.click(screen.getByRole("button", { name: "My own next" }));

    expect(screen.getByLabelText("Done?")).toBeInTheDocument();
  });
});

describe("useEngine", () => {
  it("creates the engine once, and keeps it across re-renders and Strict Mode", () => {
    const seen: FormEngine[] = [];
    function Probe() {
      const engine = useEngine(schema, { telemetry });
      const first = useRef(engine);
      seen.push(engine);
      return <span>{first.current === engine ? "same" : "different"}</span>;
    }
    const { rerender } = render(
      <StrictMode>
        <Probe />
      </StrictMode>,
    );
    rerender(
      <StrictMode>
        <Probe />
      </StrictMode>,
    );

    expect(new Set(seen).size).toBe(1);
    expect(screen.getByText("same")).toBeInTheDocument();
  });

  it("makes a lean engine from a flow map", () => {
    const { flow, content } = compile(schema);
    const { result } = renderHook(() => useEngine({ flow, content }, { telemetry }));

    expect(typeof (result.current as { addContent?: unknown }).addContent).toBe("function");
  });
});

describe("lean engines", () => {
  const { flow, content } = compile(schema);

  it("renders a lean engine with its content", () => {
    const engine = createFlowEngine({ flow, content }, { telemetry });
    render(<FormRenderer engine={engine} />);

    expect(screen.getByLabelText("Your name")).toBeInTheDocument();
  });

  it("shows text the moment it arrives", () => {
    const engine = createFlowEngine({ flow }, { telemetry });
    render(<FormRenderer engine={engine} />);

    act(() => engine.addContent(content));

    expect(screen.getByLabelText("Your name")).toBeInTheDocument();
  });

  it("re-renders when the step's text changes while it is on screen", () => {
    const engine = createFlowEngine({ flow, content }, { telemetry });
    render(<FormRenderer engine={engine} />);
    const renamed = structuredClone(content);
    (renamed.items.name as { l: string }).l = "Votre nom";

    act(() => engine.addContent(renamed));

    expect(screen.getByLabelText("Votre nom")).toBeInTheDocument();
  });

  it("shows a placeholder while the step's text loads, then the step", async () => {
    let release: () => void = () => {};
    const loadContent = (ids: string[]) =>
      new Promise<ContentPack>((resolve) => {
        release = () => resolve(pick(content, ids));
      });
    const engine = createFlowEngine({ flow }, { telemetry, loadContent });
    render(<FormRenderer engine={engine} />);

    expect(screen.getByRole("status")).toHaveAttribute("aria-busy", "true");
    // The step itself is not drawn at all until its text is here.
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();

    await act(async () => release());

    expect(screen.getByLabelText("Your name")).toBeInTheDocument();
  });

  it("shows a load failure with Retry, which loads the step", async () => {
    let fail = true;
    const loadContent = async (ids: string[]) => {
      if (fail) {
        throw new Error("offline");
      }
      return pick(content, ids);
    };
    const engine = createFlowEngine({ flow }, { telemetry, loadContent, retry: { attempts: 0 } });
    render(<FormRenderer engine={engine} />);
    await waitFor(() => expect(screen.getByRole("alert")).toBeInTheDocument());

    fail = false;
    fireEvent.click(screen.getByRole("button", { name: "Retry" }));

    await waitFor(() => expect(screen.getByLabelText("Your name")).toBeInTheDocument());
  });
});

describe("useEngineState", () => {
  it("re-renders a component only when its slice of state changes", () => {
    const engine = createEngine(schema, { telemetry });
    let renders = 0;
    // An object selector: a fresh object every time, so equality decides.
    const sameName = (a: { name: unknown }, b: { name: unknown }) => a.name === b.name;
    function NameOnly() {
      const picked = useEngineState(engine, (s) => ({ name: s.values.name }), sameName);
      renders += 1;
      return <span>{String(picked.name ?? "")}</span>;
    }
    render(<NameOnly />);
    const before = renders;

    act(() => engine.setValue("city", "Paris"));
    expect(renders).toBe(before);

    act(() => engine.setValue("name", "Ada"));
    expect(renders).toBe(before + 1);
  });
});

describe("the one-liners", () => {
  it("<Form> is the 1.x <FormEngineRenderer>, kept for migration", () => {
    expect(Form).toBe(FormEngineRenderer);
  });

  it("useFormEngine (1.x) exposes every engine method, 2.0 ones included", () => {
    const { result } = renderHook(() => useFormEngine(schema, { telemetry }));

    expect(result.current.goToStep("s1")).toBe(true);
    expect(result.current.state.currentSectionId).toBe("s1");
  });
});

function pick(pack: ContentPack, ids: string[]): ContentPack {
  const from = <T,>(all: Record<string, T>) =>
    Object.fromEntries(ids.filter((id) => id in all).map((id) => [id, all[id]]));
  return { ...pack, sections: from(pack.sections), items: from(pack.items) };
}
