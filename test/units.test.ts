import {
  formatCoordinate,
  formatLength,
  formatPercent,
  roundTo,
  toDisplayValue,
} from '../src/core/units';

const px = { unit: 'px', scale: 1, remBase: 16 };

describe('units', () => {
  test('roundTo strips float noise', () => {
    expect(roundTo(187.50000001)).toBe(187.5);
    expect(roundTo(0.1 + 0.2)).toBe(0.3);
    expect(roundTo(10)).toBe(10);
  });

  test('px passthrough at @1x', () => {
    expect(formatLength(375, px)).toBe('375px');
  });

  test('@2x design divides by 2', () => {
    expect(formatLength(375, { ...px, scale: 2 })).toBe('187.5px');
  });

  test('@3x design', () => {
    expect(toDisplayValue(750, { ...px, scale: 3 })).toBe(250);
  });

  test('dp uses the same scale division', () => {
    expect(formatLength(96, { unit: 'dp', scale: 2, remBase: 16 })).toBe('48dp');
  });

  test('rem divides by remBase after scale', () => {
    expect(formatLength(32, { unit: 'rem', scale: 1, remBase: 16 })).toBe('2rem');
    expect(formatLength(64, { unit: 'rem', scale: 2, remBase: 16 })).toBe('2rem');
  });

  test('invalid scale falls back to 1', () => {
    expect(formatLength(100, { unit: 'px', scale: 0, remBase: 16 })).toBe('100px');
  });

  test('coordinates', () => {
    expect(formatCoordinate(20, 40.5, px)).toBe('20, 40.5');
  });

  test('percent of base', () => {
    expect(formatPercent(50, 200)).toBe('25%');
    expect(formatPercent(1, 3)).toBe('33.33%');
    expect(formatPercent(10, 0)).toBe('0%');
  });
});
