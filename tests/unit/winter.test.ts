import { describe, expect, it } from 'vitest';
import { isWinterActive, isWinterSeason } from '../../src/core/util';

describe('winter season helpers', () => {
  it('detects meteorological winter months (Dec, Jan, Feb)', () => {
    expect(isWinterSeason(new Date(2026, 11, 25))).toBe(true);
    expect(isWinterSeason(new Date(2026, 0, 15))).toBe(true);
    expect(isWinterSeason(new Date(2026, 1, 1))).toBe(true);

    expect(isWinterSeason(new Date(2026, 2, 1))).toBe(false);
    expect(isWinterSeason(new Date(2026, 5, 15))).toBe(false);
    expect(isWinterSeason(new Date(2026, 10, 30))).toBe(false);
  });

  it('resolves auto, on, and off settings', () => {
    const winter = new Date(2026, 11, 25);
    const summer = new Date(2026, 6, 15);

    expect(isWinterActive('auto', winter)).toBe(true);
    expect(isWinterActive('auto', summer)).toBe(false);
    expect(isWinterActive('on', summer)).toBe(true);
    expect(isWinterActive('off', winter)).toBe(false);
    expect(isWinterActive(false, winter)).toBe(false);
  });
});
