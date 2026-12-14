import { afterEach, describe, expect, it, vi } from 'vitest';

// The 2.0 announcement and the "written for 1.x" notes go live with 2.0 and
// not before (workspace Rule 9): a production build without FC_V2 shows neither.

async function loadBlog(env: { NODE_ENV: string; FC_V2?: string }) {
  vi.resetModules();
  vi.stubEnv('NODE_ENV', env.NODE_ENV);
  vi.stubEnv('FC_V2', env.FC_V2 ?? '');
  return import('../../lib/blog');
}

afterEach(() => vi.unstubAllEnvs());

describe('the blog before 2.0 is published', () => {
  it('leaves the announcement out of the list, its page and the routes', async () => {
    const blog = await loadBlog({ NODE_ENV: 'production' });

    expect(blog.getAllPosts().map((p) => p.slug)).not.toContain('fieldcraft-2-0');
    expect(blog.getPostBySlug('fieldcraft-2-0')).toBeNull();
    expect(blog.getAllSlugs()).not.toContain('fieldcraft-2-0');
  });

  it('shows no 1.x note on older posts', async () => {
    const blog = await loadBlog({ NODE_ENV: 'production' });

    expect(blog.getPostBySlug('introducing-fieldcraft')?.writtenFor1x).toBe(false);
  });
});

describe('the blog once 2.0 is published', () => {
  it('lists the announcement and serves its page', async () => {
    const blog = await loadBlog({ NODE_ENV: 'production', FC_V2: '1' });

    expect(blog.getAllPosts().map((p) => p.slug)).toContain('fieldcraft-2-0');
    expect(blog.getPostBySlug('fieldcraft-2-0')?.title).toMatch(/2\.0/);
    expect(blog.getAllSlugs()).toContain('fieldcraft-2-0');
  });

  it('marks the posts that show 1.x code', async () => {
    const blog = await loadBlog({ NODE_ENV: 'production', FC_V2: '1' });

    expect(blog.getPostBySlug('introducing-fieldcraft')?.writtenFor1x).toBe(true);
    expect(blog.getPostBySlug('fieldcraft-2-0')?.writtenFor1x).toBe(false);
  });
});
