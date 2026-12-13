// A server component: it imports the schema (server-safe) and hands it to a
// client component. The engine entries must import fine on the server.
import { contactForm } from "@squaredr/fieldcraft/templates";
import { validateSchema } from "@squaredr/fieldcraft";
import { Contact } from "./Contact";

export default function Page() {
  const schema = validateSchema(contactForm.schema);
  return (
    <main style={{ maxWidth: 720, margin: "2rem auto" }}>
      <h1>Contact</h1>
      <Contact schema={schema} />
    </main>
  );
}
