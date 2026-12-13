import { describe, it, expect } from 'vitest';
import { versionHref } from '../../../utils/docs/version-href';

const versions = {
  current: [{ href: '/docs' }, { href: '/docs/react/hooks' }, { href: '/docs/react/layouts' }],
  v1: [{ href: '/docs/v1' }, { href: '/docs/v1/react/hooks' }, { href: '/docs/v1/deprecations' }],
  v1Base: '/docs/v1',
};

describe('versionHref', () => {
  it('goes to the same page in 1.x', () => {
    expect(versionHref('/docs/react/hooks', false, versions)).toBe('/docs/v1/react/hooks');
    expect(versionHref('/docs', false, versions)).toBe('/docs/v1');
  });

  it('goes to the same page in 2.0', () => {
    expect(versionHref('/docs/v1/react/hooks', true, versions)).toBe('/docs/react/hooks');
    expect(versionHref('/docs/v1', true, versions)).toBe('/docs');
  });

  it("falls back to the version's home when the page is not there", () => {
    expect(versionHref('/docs/react/layouts', false, versions)).toBe('/docs/v1');
    expect(versionHref('/docs/v1/deprecations', true, versions)).toBe('/docs');
  });
});
