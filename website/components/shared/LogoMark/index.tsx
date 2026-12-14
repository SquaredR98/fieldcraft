import './styles.css';

/** FieldCraft's mark: three bars, drawn in the surrounding text colour (amber stays amber). */
export function LogoMark() {
  return (
    <span className="fc-logo-mark" aria-hidden="true">
      <span className="fc-logo-mark__bar fc-logo-mark__bar--outlined" />
      <span className="fc-logo-mark__bar fc-logo-mark__bar--filled" />
      <span className="fc-logo-mark__bar fc-logo-mark__bar--amber" />
    </span>
  );
}
