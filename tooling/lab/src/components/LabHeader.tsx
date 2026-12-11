import { BrandMark } from "../present/BrandMark";

type Props = {
  passing: number;
  total: number;
  scenarioId: string;
  /** Steps applied, so Present opens on the same moment. */
  step: number;
  /** Present mode is a page of the standalone Lab; an embedded Lab has none. */
  showPresent: boolean;
  listOpen: boolean;
  onToggleList: () => void;
};

export function LabHeader(props: Props) {
  const { passing, total, scenarioId, step, showPresent, listOpen, onToggleList } = props;
  const query = new URLSearchParams({ present: "1", scenario: scenarioId, step: String(step) });
  const present = `?${query}`;
  const allPass = passing === total;

  return (
    // Not a <header>: embedded, the host page owns the banner landmark.
    <div className="fc-lab-header">
      <div className="fc-lab-header__brand">
        <BrandMark />
        <span className="fc-lab-header__tool">Lab</span>
      </div>
      <button
        type="button"
        className="fc-lab-btn fc-lab-header__toggle"
        aria-expanded={listOpen}
        onClick={onToggleList}
      >
        {listOpen ? "Hide scenarios" : "Scenarios"}
      </button>
      <span className="fc-lab-header__runs" data-status={allPass ? "passed" : "failed"}>
        <i aria-hidden="true" />
        {passing} of {total} scenarios pass
      </span>
      {showPresent && (
        <a className="fc-lab-btn fc-lab-btn--primary" href={present}>
          Present
        </a>
      )}
    </div>
  );
}
