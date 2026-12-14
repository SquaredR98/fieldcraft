import Link from 'next/link';
import { LogoMark } from '@/components/shared/LogoMark';
import './styles.css';

export function Logo() {
  return (
    <Link href="/" className="fc-logo">
      <LogoMark />
      <div className="fc-logo-text">
        <div className="fc-logo-wordmark">FieldCraft</div>
        <div className="fc-logo-endorsement">by SquaredR</div>
      </div>
    </Link>
  );
}
