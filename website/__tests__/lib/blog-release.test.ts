import { describe, expect, it } from 'vitest';
import { getAllPosts, getAllSlugs, getPostBySlug } from '../../lib/blog';

// 2.0 shipped on 2026-12-14: the announcement is published and posts that show
// 1.x code say so. (Before that, `release: "2.0"` held the post back.)

describe('the blog with 2.0 live', () => {
  it('lists the announcement and serves its page', () => {
    expect(getAllPosts().map((p) => p.slug)).toContain('fieldcraft-2-0');
    expect(getPostBySlug('fieldcraft-2-0')?.title).toMatch(/2\.0/);
    expect(getAllSlugs()).toContain('fieldcraft-2-0');
  });

  it('marks the posts that show 1.x code', () => {
    expect(getPostBySlug('introducing-fieldcraft')?.writtenFor1x).toBe(true);
    expect(getPostBySlug('fieldcraft-2-0')?.writtenFor1x).toBe(false);
  });
});
