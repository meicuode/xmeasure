import {
  formatColor,
  parseHex,
  rgbKey,
  smColor,
} from '../src/core/colors';

describe('colors', () => {
  test('parse 6-digit hex', () => {
    expect(parseHex('#FF5500')).toEqual({ r: 255, g: 85, b: 0, a: 1 });
  });

  test('parse 8-digit hex with alpha', () => {
    const c = parseHex('#FF550080');
    expect(c).not.toBeNull();
    expect(c!.a).toBeCloseTo(0.5, 1);
  });

  test('parse 3-digit shorthand', () => {
    expect(parseHex('#f50')).toEqual({ r: 255, g: 85, b: 0, a: 1 });
  });

  test('rejects garbage', () => {
    expect(parseHex('nope')).toBeNull();
    expect(parseHex('#12345')).toBeNull();
  });

  test('smColor produces all four formats', () => {
    const c = smColor('#FF5500')!;
    expect(c['color-hex']).toBe('#FF5500 100%');
    expect(c['argb-hex']).toBe('#FFFF5500');
    expect(c['css-rgba']).toBe('rgba(255,85,0,1)');
    expect(c['ui-color']).toBe('(r:1.00 g:0.33 b:0.00 a:1.00)');
  });

  test('color-hex carries alpha percentage when < 100%', () => {
    const c = smColor('#FF550080')!;
    expect(c['color-hex']).toBe('#FF5500 50%');
    expect(c['argb-hex']).toBe('#80FF5500');
  });

  test('formatColor honors the requested format', () => {
    expect(formatColor('#000000', 'css-rgba')).toBe('rgba(0,0,0,1)');
    expect(formatColor('#000000', 'argb-hex')).toBe('#FF000000');
  });

  test('rgbKey normalizes for name matching', () => {
    expect(rgbKey('#ff5500')).toBe('#FF5500');
    expect(rgbKey('#FF5500CC')).toBe('#FF5500');
    expect(rgbKey('xyz')).toBeNull();
  });
});
