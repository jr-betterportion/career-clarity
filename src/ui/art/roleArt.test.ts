import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { content } from '../../content';
import { AnswerPen, EmptyArt, HeroArt, RestLine, RoleTiles, StoryLine } from './Art';
import { EMPTY_TILES, HERO_TILES, ROLE_ART } from './roleArt';

describe('role artwork', () => {
  it('gives every role in the catalog both a tile composition and a pen line, so a new role cannot ship without art', () => {
    const missing = content.roles.filter((role) => !ROLE_ART[role.id]?.tiles.length || !ROLE_ART[role.id]?.line.d || !ROLE_ART[role.id]?.line.dot);
    expect(missing.map((role) => role.id)).toEqual([]);
    expect(content.roles).toHaveLength(24);
  });

  it('has no art for a role that is not in the catalog', () => {
    const ids = new Set(content.roles.map((role) => role.id));
    expect(Object.keys(ROLE_ART).filter((id) => !ids.has(id))).toEqual([]);
  });

  it('keeps every tile on its grid and every line starting at the left edge, so the thread joins up', () => {
    const inside = (tiles: readonly (readonly [number, number, ...unknown[]])[], cols: number, rows: number) => tiles.every(([col, row]) => col >= 0 && col < cols && row >= 0 && row < rows);
    for (const [id, art] of Object.entries(ROLE_ART)) {
      expect(inside(art.tiles, 8, 3), id).toBe(true);
      expect(art.line.d, id).toMatch(/^M0 \d+ /);
      // Two shapes on one square would hide each other.
      expect(new Set(art.tiles.map(([col, row]) => `${col},${row}`)).size, id).toBe(art.tiles.length);
    }
    expect(inside(HERO_TILES, 16, 3)).toBe(true);
    expect(inside(EMPTY_TILES.clues, 5, 2) && inside(EMPTY_TILES.compare, 5, 2)).toBe(true);
  });

  it('renders every piece as decoration: hidden from assistive technology, with no text and no focusable parts', () => {
    const pieces = [
      createElement(RoleTiles, { roleId: 'plumber' }),
      createElement(StoryLine, { roleId: 'plumber', storyId: 'plumber_a' }),
      createElement(HeroArt),
      createElement(RestLine),
      createElement(EmptyArt, { kind: 'clues' }),
      createElement(EmptyArt, { kind: 'compare' }),
      createElement(AnswerPen),
    ];
    for (const piece of pieces) {
      const html = renderToStaticMarkup(piece);
      expect(html).toMatch(/^<(div|svg)[^>]* aria-hidden="true"/);
      expect(html).not.toMatch(/<text|<title|<a |tabindex/i);
      expect(html.replace(/<[^>]+>/g, '')).toBe('');
    }
  });

  it('draws nothing for a role it does not know, rather than a wrong picture', () => {
    expect(renderToStaticMarkup(createElement(RoleTiles, { roleId: 'not_a_role' }))).toBe('');
    expect(renderToStaticMarkup(createElement(StoryLine, { roleId: 'not_a_role', storyId: 'x' }))).toBe('');
  });
});
