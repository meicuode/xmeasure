import { encodeLayer, slugify } from '../src/spec/schema';
import { XLayerData } from '../src/spec/model';

function layer(partial: Partial<XLayerData> = {}): XLayerData {
  return {
    id: 'ABC-123',
    name: 'Card/BG',
    type: 'shape',
    rect: { x: 10.04, y: 20, width: 100.06, height: 40 },
    rotation: 0,
    opacity: 1,
    radius: [8, 8, 8, 8],
    fills: [{ type: 'color', color: '#FF5500' }],
    borders: [{ position: 'inside', thickness: 1, color: '#DDDDDD' }],
    shadows: [
      { inner: false, x: 0, y: 2, blur: 4, spread: 0, color: '#00000033' },
    ],
    styleName: 'Cards/Default',
    exportFormats: [],
    ...partial,
  };
}

describe('schema encoding', () => {
  test('encodes rects to 1 decimal', () => {
    const l = encodeLayer(layer());
    expect(l.rect).toEqual({ x: 10, y: 20, width: 100.1, height: 40 });
  });

  test('fill/border/shadow use upstream string enums and SMColor objects', () => {
    const l = encodeLayer(layer());
    expect(l.fills![0].fillType).toBe('color');
    expect(l.fills![0].color!['color-hex']).toBe('#FF5500 100%');
    expect(l.borders![0].position).toBe('inside');
    expect(l.borders![0].fillType).toBe('color');
    expect(l.shadows![0].type).toBe('outer');
    expect(l.shadows![0].blurRadius).toBe(4);
    expect(l.styleName).toBe('Cards/Default');
    expect(l.css).toContain('background: #FF5500;');
  });

  test('uniform radius encodes as a single number', () => {
    expect(encodeLayer(layer({ radius: [8, 8, 8, 8] })).radius).toBe(8);
    expect(encodeLayer(layer({ radius: [] })).radius).toBe(0);
  });

  test('mixed radius encodes as an array', () => {
    expect(encodeLayer(layer({ radius: [8, 0, 8, 0] })).radius).toEqual([
      8, 0, 8, 0,
    ]);
  });

  test('gradient encoding uses string type', () => {
    const l = encodeLayer(
      layer({
        fills: [
          {
            type: 'gradient',
            gradient: {
              type: 'linear',
              from: { x: 0.5, y: 0 },
              to: { x: 0.5, y: 1 },
              stops: [
                { color: '#000000', position: 0 },
                { color: '#FFFFFF', position: 1 },
              ],
            },
          },
        ],
      })
    );
    expect(l.fills![0].fillType).toBe('gradient');
    expect(l.fills![0].gradient!.type).toBe('linear');
    expect(l.fills![0].gradient!.colorStops).toHaveLength(2);
  });

  test('slice layers carry only geometry + exportable', () => {
    const l = encodeLayer(layer({ type: 'slice' }));
    expect(l.type).toBe('slice');
    expect(l.exportable).toEqual([]);
    expect(l.fills).toBeUndefined();
    expect(l.css).toBeUndefined();
  });

  test('text fields only on text layers', () => {
    const shape = encodeLayer(layer());
    expect(shape.content).toBeUndefined();
    const text = encodeLayer(
      layer({
        type: 'text',
        text: {
          content: 'Hello',
          color: '#333333',
          fontSize: 14,
          fontFamily: 'PingFang SC',
          alignment: 'center',
          letterSpacing: null,
          lineHeight: 20,
        },
      })
    );
    expect(text.content).toBe('Hello');
    expect(text.fontFace).toBe('PingFang SC');
    expect(text.textAlign).toBe('center');
    // upstream defaults letterSpacing to 0 when absent
    expect(text.letterSpacing).toBe(0);
    expect(text.lineHeight).toBe(20);
  });

  test('slug strips punctuation and lowercases (upstream toSlug)', () => {
    const slug = slugify('Home / V2!', 'ABCDEF12-3456');
    expect(slug).toBe('home-v2');
    expect(slugify('', 'ABCDEF12')).toBe('abcdef12');
  });
});
