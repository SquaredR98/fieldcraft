import type { ReactNode } from "react";
import type { AsideSlotProps } from "../slots/SlotsContext";
import { useSlots } from "../slots/SlotsContext";
import { useText } from "../messages/MessagesContext";
import { useFormLoading } from "../loading/LoadingContext";
import { useDomId } from "../hooks/useDomId";

/** The `split` side panel: the section's intro over the journey. */
function SplitAside({ show, intro, chapters, displayMode }: AsideSlotProps) {
  const domId = useDomId();
  const t = useText();
  const loading = useFormLoading().status === "loading";
  const classic = displayMode === "classic";
  const showIntro = show !== "journey" && !classic && intro;
  const showJourney = show !== "intro" || classic;
  return (
    <aside className="fc-split__aside" data-slot="aside">
      <div className="fc-split__aside-body">
        {showIntro && (
          <div className="fc-split__intro">
            {!classic && (
              <p className="fc-split__part">
                {t("progress.partOf", { current: chapters.current, total: chapters.total })}
              </p>
            )}
            {intro.title ? (
              <p className="fc-split__title">{intro.title}</p>
            ) : (
              loading && <span className="fc-skeleton fc-skeleton--title" aria-hidden="true" />
            )}
            {intro.description && <p className="fc-split__description">{intro.description}</p>}
          </div>
        )}
        {showJourney && (
          <ol className="fc-split__journey" aria-label={t("split.journey")}>
            {chapters.sections.map((section, index) => (
              <li
                key={section.id}
                className="fc-split__step"
                data-state={classic ? undefined : section.state}
                aria-current={!classic && section.state === "current" ? "step" : undefined}
              >
                <span className="fc-split__marker" aria-hidden="true">
                  {!classic && section.state === "done" ? (
                    <svg viewBox="0 0 16 16" width="12" height="12">
                      <path
                        d="m3.5 8.5 3 3 6-7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    index + 1
                  )}
                </span>
                {!section.title && (loading || section.pending) ? (
                  <span className="fc-skeleton fc-skeleton--line-short" aria-hidden="true" />
                ) : classic ? (
                  <a href={`#${domId(`fc-section-title-${section.id}`)}`}>{section.title}</a>
                ) : (
                  section.title
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </aside>
  );
}

/** Lays the form out as a side panel and the fields when the layout is `split`; otherwise its children as they are. */
export function SplitFrame({
  panel,
  children,
}: {
  panel: AsideSlotProps | null;
  children: ReactNode;
}) {
  const { Aside } = useSlots();
  if (!panel) {
    return <>{children}</>;
  }
  const Panel = Aside ?? SplitAside;
  return (
    <div className="fc-split">
      <Panel {...panel} />
      <div className="fc-split__main">{children}</div>
    </div>
  );
}
