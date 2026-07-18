/**
 * Artboard tree walker: flattens visible, non-mark layers into XLayerData in
 * back→front order (the order the viewer's hit-testing expects).
 *
 * Symbol instances are emitted as a single 'symbol' entry, then expanded:
 * the instance is duplicated, detached to a plain group (recursively) and
 * its children are walked like normal layers before the copy is removed.
 */
import { extractLayer } from './extract';
import { XLayerData } from './model';
import { isMarkName } from '../marks/container';

export type VisitFn = (data: XLayerData, liveLayer: any) => void;

export function walkArtboard(artboard: any, visit: VisitFn): void {
  walkChildren(artboard, artboard, visit);
}

function walkChildren(container: any, artboard: any, visit: VisitFn): void {
  const layers = container && container.layers;
  if (!layers || typeof layers.forEach !== 'function') return;
  layers.forEach((layer: any) => {
    walkLayer(layer, artboard, visit);
  });
}

function walkLayer(layer: any, artboard: any, visit: VisitFn): void {
  try {
    if (!layer || layer.hidden) return;
    if (isMarkName(layer.name)) return;
    const type = String(layer.type);
    if (type === 'HotSpot' || type === 'Page') return;

    if (type === 'Group') {
      const data = extractLayer(layer, artboard);
      if (data.exportFormats.length) {
        // upstream isSliceGroup: an exportable group is a slice; its children
        // are suppressed (hasSlice state)
        visit(data, layer);
        return;
      }
      // plain groups are structure, not content — descend only
      walkChildren(layer, artboard, visit);
      return;
    }

    if (type === 'SymbolInstance') {
      const data = extractLayer(layer, artboard);
      visit(data, layer);
      // upstream getSymbol: only expand when the master itself is NOT an
      // exportable slice (otherwise the instance is treated as one asset)
      if (!data.masterExportFormats) {
        expandSymbolInstance(layer, artboard, visit);
      }
      return;
    }

    if (
      type === 'ShapePath' ||
      type === 'Shape' ||
      type === 'Text' ||
      type === 'Image' ||
      type === 'Slice'
    ) {
      visit(extractLayer(layer, artboard), layer);
      return;
    }

    // unknown/new layer types: still record basic geometry
    visit(extractLayer(layer, artboard), layer);
  } catch (e) {
    // never let a single broken layer abort the whole export
  }
}

function expandSymbolInstance(instance: any, artboard: any, visit: VisitFn): void {
  let copy: any = null;
  let detached: any = null;
  try {
    if (typeof instance.duplicate !== 'function') return;
    copy = instance.duplicate();
    if (typeof copy.detach === 'function') {
      detached = copy.detach({ recursively: true });
    }
    const root = detached || copy;
    if (root && root.layers) {
      walkChildren(root, artboard, visit);
    }
  } catch (e) {
    // symbol expansion is best-effort; the instance entry itself is enough
  } finally {
    try {
      if (detached) detached.remove();
      else if (copy) copy.remove();
    } catch (e) {
      // leaked copies are cleaned by undo; nothing else to do
    }
  }
}
