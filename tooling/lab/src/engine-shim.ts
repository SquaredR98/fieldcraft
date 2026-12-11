import { createEngine as create, type FormEngine } from "@squaredr/fieldcraft";

// What the 1.x React renderer gets when it imports @squaredr/fieldcraft-core
// (see engine-alias.ts): the 2.0 engine, plus a way back to it. The renderer
// hands onReady a wrapper that exposes only 1.x methods, so 2.0 additions
// such as goToStep are out of reach through it. The Lab finds the real engine
// behind the wrapper instead. Goes away with the alias when /react exists.

export * from "@squaredr/fieldcraft";

// Weak, so an engine the renderer has dropped is never kept alive here.
const made: WeakRef<FormEngine>[] = [];

export const createEngine: typeof create = (schema, options) => {
  const engine = create(schema, options);
  made.push(new WeakRef(engine));
  return engine;
};

function stateOf(engine: FormEngine): unknown {
  try {
    return engine.getState();
  } catch {
    return undefined; // destroyed
  }
}

/** The engine behind the renderer's wrapper: the one whose state is the very same object. */
export function engineBehind(wrapper: { getState(): unknown }): FormEngine | undefined {
  const state = wrapper.getState();
  for (let i = made.length - 1; i >= 0; i--) {
    const engine = made[i].deref();
    if (!engine) {
      made.splice(i, 1);
    } else if (stateOf(engine) === state) {
      return engine;
    }
  }
  return undefined;
}
