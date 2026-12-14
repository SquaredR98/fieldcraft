import type { CSSProperties, HTMLAttributes } from 'react';
import type { FormEngineTheme } from '@squaredr/fieldcraft';
import './styles.css';

/** Each section's own pattern; all of them take their colour from the preview's theme. */
export type BackdropFlavour = 'rings' | 'aurora' | 'blueprint' | 'contours';

type Props = HTMLAttributes<HTMLDivElement> & {
  /** The preview's theme: its background fills the screen. The tint comes from --fc-preview-accent. */
  theme: FormEngineTheme;
  flavour?: BackdropFlavour;
  /** Set the form on a lifted card over the backdrop. */
  card?: boolean;
};

/** Wraps a DeviceFrame and paints a backdrop behind the form, tinted by the preview's theme. */
export function FormBackdrop({ theme, flavour = 'rings', card, className, style, ...rest }: Props) {
  const screen = { ...style, '--pg-bg': theme.colors?.background } as CSSProperties;
  return (
    <div
      {...rest}
      data-flavour={flavour}
      data-card={card ? '' : undefined}
      className={className ? `fc-form-backdrop ${className}` : 'fc-form-backdrop'}
      style={screen}
    />
  );
}
