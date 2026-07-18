/**
 * Mark visual constants. Dimension values are at scale factor f = 1 and get
 * multiplied by the configured design scale so marks keep a constant size
 * relative to the design (matching the classic Sketch Measure look).
 */

export const THEME = {
  color: {
    /** measurement red-orange used by size/spacing/coordinate/overlay marks */
    measure: '#FF5500',
    measureFill: '#FF550033',
    labelText: '#FFFFFF',
    propertyBg: '#FFFFFF',
    propertyBorder: '#CCCCCC',
    propertyText: '#333333',
    leader: '#B4B4B4',
    noteBg: '#FFF9B1',
    noteBorder: '#F5C623',
    noteText: '#333333',
    noteBadge: '#F5A623',
    noteBadgeText: '#FFFFFF',
  },
  dim: {
    fontSize: 12,
    labelPadX: 4,
    labelPadY: 2,
    labelRadius: 2,
    /** thickness of measurement bars */
    bar: 1,
    /** length of the perpendicular end ticks on measurement bars */
    tick: 5,
    /** offset between a layer edge and an outside bar / label gap */
    gap: 4,
    /** property callout leader line length (legacy; bubble uses tail) */
    leader: 15,
    cardPadX: 8,
    cardPadY: 6,
    cardRadius: 2,
    /** speech-bubble corner radius for property marks */
    bubbleRadius: 6,
    /** speech-bubble tail (triangle) base width / height */
    tailW: 10,
    tailH: 5,
    noteBadge: 16,
    noteMaxWidth: 200,
  },
  fontFamily: 'Helvetica Neue',
};

export type Theme = typeof THEME;
