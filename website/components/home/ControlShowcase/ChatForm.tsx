'use client';

import type { FormEngine } from '@squaredr/fieldcraft';
import { useEngineState, useField } from '@squaredr/fieldcraft/react';

function ChatTurn({ engine, id }: { engine: FormEngine; id: string }) {
  const f = useField(engine, id);
  return (
    <div className="fc-chat__turn">
      {f.options.length > 0 ? (
        <p className="fc-chat__bot" {...f.groupLabelProps}>
          {f.label}
        </p>
      ) : (
        <label className="fc-chat__bot" {...f.labelProps}>
          {f.label}
        </label>
      )}
      {f.options.length > 0 ? (
        <div className="fc-chat__chips" {...f.groupProps}>
          {f.options.map((o) => (
            <button
              key={o.value}
              type="button"
              aria-pressed={f.value === o.value}
              onClick={() => {
                f.setValue(o.value);
                f.touch();
              }}
            >
              {o.label}
            </button>
          ))}
        </div>
      ) : (
        <input
          {...f.inputProps}
          className="fc-chat__me"
          value={typeof f.value === 'string' ? f.value : ''}
          onChange={(e) => f.setValue(e.target.value)}
          placeholder="Type your answer"
        />
      )}
      {f.error && (
        <p className="fc-chat__error" {...f.errorProps}>
          {f.error}
        </p>
      )}
    </div>
  );
}

/** Level 3: the same engine, drawn as a chat with useField. */
export function ChatForm({ engine }: { engine: FormEngine }) {
  const ids = engine.getSchema().sections.flatMap((s) => s.questions.map((q) => q.id));
  const submitted = useEngineState(engine, (s) => s.isSubmitted);
  const name = useEngineState(engine, (s) => s.values.name);

  return (
    <div className="fc-chat">
      {ids.map((id) => (
        <ChatTurn key={id} engine={engine} id={id} />
      ))}
      {submitted ? (
        <p className="fc-chat__bot" role="status">
          You&rsquo;re in{typeof name === 'string' && name ? `, ${name}` : ''}.
        </p>
      ) : (
        <button type="button" className="fc-chat__send" onClick={() => void engine.submit()}>
          Send
        </button>
      )}
    </div>
  );
}
