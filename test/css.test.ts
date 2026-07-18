import { cssFor } from '../src/spec/css';
import { XLayerData } from '../src/spec/model';

function baseLayer(partial: Partial<XLayerData> = {}): XLayerData {
  return {
    id: 'L1',
    name: 'Rect',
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

describe('cssFor', () => {
  test('always emits width/height', () => {
    const css = cssFor(baseLayer());
    expect(css).toContain('width: 100px;');
    expect(css).toContain('height: 40px;');
  });

  test('solid fill → background', () => {
    const css = cssFor(
      baseLayer({ fills: [{ type: 'color', color: '#FF5500' }] })
    );
    expect(css).toContain('background: #FF5500;');
  });

  test('translucent fill → rgba background', () => {
    const css = cssFor(
      baseLayer({ fills: [{ type: 'color', color: '#FF550080' }] })
    );
    expect(css.some((l) => l.startsWith('background: rgba(255,85,0,'))).toBe(
      true
    );
  });

  test('linear gradient', () => {
    const css = cssFor(
      baseLayer({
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
    const line = css.find((l) => l.indexOf('linear-gradient') !== -1)!;
    expect(line).toBeDefined();
    expect(line).toContain('180deg');
    expect(line).toContain('#000000 0%');
    expect(line).toContain('#FFFFFF 100%');
  });

  test('border, uniform radius, shadow, opacity', () => {
    const css = cssFor(
      baseLayer({
        borders: [{ position: 'inside', thickness: 2, color: '#DDDDDD' }],
        radius: [4, 4, 4, 4],
        shadows: [
          { inner: false, x: 0, y: 2, blur: 4, spread: 0, color: '#00000033' },
        ],
        opacity: 0.5,
      })
    );
    expect(css).toContain('border: 2px solid #DDDDDD;');
    expect(css).toContain('border-radius: 4px;');
    expect(
      css.some((l) => l.startsWith('box-shadow: 0px 2px 4px 0px rgba(0,0,0,'))
    ).toBe(true);
    expect(css).toContain('opacity: 0.5;');
  });

  test('mixed radius uses 4-value form', () => {
    const css = cssFor(baseLayer({ radius: [4, 0, 4, 0] }));
    expect(css).toContain('border-radius: 4px 0px 4px 0px;');
  });

  test('text layer emits typography instead of background', () => {
    const css = cssFor(
      baseLayer({
        type: 'text',
        fills: [{ type: 'color', color: '#FF0000' }],
        text: {
          content: 'Hi',
          color: '#333333',
          fontSize: 14,
          fontFamily: 'PingFang SC',
          alignment: 'center',
          letterSpacing: 0.5,
          lineHeight: 20,
        },
      })
    );
    expect(css).toContain('color: #333333;');
    expect(css).toContain('font-family: "PingFang SC";');
    expect(css).toContain('font-size: 14px;');
    expect(css).toContain('line-height: 20px;');
    expect(css).toContain('letter-spacing: 0.5px;');
    expect(css).toContain('text-align: center;');
    expect(css.some((l) => l.startsWith('background'))).toBe(false);
  });
});
