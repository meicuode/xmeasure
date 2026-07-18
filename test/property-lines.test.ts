import { propertyLines } from '../src/marks/property-lines';
import { PROPERTY_KEYS } from '../src/core/settings';
import { XLayerData } from '../src/spec/model';

const ALL = PROPERTY_KEYS.slice() as any;

function ctx(overrides: any = {}) {
  return {
    properties: ALL,
    colorFormat: 'color-hex' as const,
    unit: { unit: 'px', scale: 1, remBase: 16 },
    colorNames: {},
    ...overrides,
  };
}

function layer(partial: Partial<XLayerData> = {}): XLayerData {
  return {
    id: 'L1',
    name: 'Button',
    type: 'shape',
    rect: { x: 0, y: 0, width: 100, height: 40 },
    rotation: 0,
    opacity: 1,
    radius: [],
    fills: [],
    borders: [],
    shadows: [],
    styleName: null,
    exportFormats: [],
    ...partial,
  };
}

describe('propertyLines', () => {
  test('layer name first', () => {
    const lines = propertyLines(layer(), ctx());
    expect(lines[0]).toBe('Button');
  });

  test('fill with color name lookup', () => {
    const lines = propertyLines(
      layer({ fills: [{ type: 'color', color: '#FF5500' }] }),
      ctx({ colorNames: { '#FF5500': 'Primary' } })
    );
    expect(lines).toContain('fill: Primary (#FF5500)');
  });

  test('border and radius and shadow', () => {
    const lines = propertyLines(
      layer({
        borders: [{ position: 'inside', thickness: 1, color: '#DDDDDD' }],
        radius: [4, 4, 4, 4],
        shadows: [
          { inner: true, x: 0, y: 1, blur: 2, spread: 0, color: '#000000' },
        ],
      }),
      ctx()
    );
    expect(lines).toContain('border: inside 1px #DDDDDD');
    expect(lines).toContain('radius: 4px');
    expect(lines).toContain('shadow: inner 0px 1px 2px 0px #000000');
  });

  test('opacity only when < 1', () => {
    expect(propertyLines(layer(), ctx()).join()).not.toContain('opacity');
    expect(propertyLines(layer({ opacity: 0.55 }), ctx())).toContain(
      'opacity: 55%'
    );
  });

  test('text properties respect unit scale', () => {
    const lines = propertyLines(
      layer({
        type: 'text',
        text: {
          content: 'Hi',
          color: '#333333',
          fontSize: 28,
          fontFamily: 'PingFang SC',
          alignment: 'left',
          letterSpacing: 1,
          lineHeight: 40,
        },
      }),
      ctx({ unit: { unit: 'px', scale: 2, remBase: 16 } })
    );
    expect(lines).toContain('font-size: 14px');
    expect(lines).toContain('font: PingFang SC');
    expect(lines).toContain('color: #333333');
    expect(lines).toContain('line: 20px');
    expect(lines).toContain('spacing: 0.5px');
  });

  test('disabled properties are omitted', () => {
    const lines = propertyLines(
      layer({ fills: [{ type: 'color', color: '#FF5500' }] }),
      ctx({ properties: ['layer-name'] })
    );
    expect(lines).toEqual(['Button']);
  });
});
