import "./styles.css";

type Props = { title: string; sub: string; value: unknown; tone?: "held" | "sent" };

export function CodeBlock({ title, sub, value, tone }: Props) {
  return (
    <section className="fc-pg-block" data-tone={tone} aria-label={title}>
      <h3 className="fc-pg-block__title">{title}</h3>
      <p className="fc-pg-block__sub">{sub}</p>
      <pre className="fc-pg-code">{JSON.stringify(value, null, 2)}</pre>
    </section>
  );
}
