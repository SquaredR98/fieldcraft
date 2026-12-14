import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import "@squaredr/fieldcraft/react/styles.css";
import { forms } from "./forms";

// One form per page: ?form=<name>. A submitted response shows in #result.
function App() {
  const name = new URLSearchParams(location.search).get("form") ?? "template";
  const [result, setResult] = useState<string | null>(null);
  const Form = forms[name];
  if (!Form) return <p>Unknown form: {name}</p>;
  return (
    <main style={{ maxWidth: 720, margin: "2rem auto" }}>
      <Form onDone={(value) => setResult(JSON.stringify(value))} />
      {result && <pre id="result">{result}</pre>}
    </main>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
