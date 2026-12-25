import { labelBackground, labelChipStyle, labelTextColor } from './labelStyles';

describe('labelTextColor', () => {
  it('uses white text on dark and saturated label colours', () => {
    expect(labelTextColor('#1d4ed8')).toBe('#ffffff');
    expect(labelTextColor('#c4342b')).toBe('#ffffff');
    expect(labelTextColor('#000')).toBe('#ffffff');
  });

  it('uses dark text on light label colours', () => {
    expect(labelTextColor('#facc15')).toBe('#172033');
    expect(labelTextColor('#ffffff')).toBe('#172033');
    expect(labelTextColor('#a7f3d0')).toBe('#172033');
  });

  it('falls back to dark text for values that are not hex colours', () => {
    expect(labelTextColor('tomato')).toBe('#172033');
  });
});

describe('labelChipStyle', () => {
  it('fills the chip with the label colour', () => {
    expect(labelChipStyle('#7c5cd6')).toEqual({ backgroundColor: '#7c5cd6', color: '#ffffff' });
  });

  it('falls back to a neutral chip for an unknown colour', () => {
    expect(labelChipStyle('not-a-colour')).toEqual({
      backgroundColor: 'var(--surface-2)',
      color: 'var(--fg)',
    });
  });
});

describe('labelBackground', () => {
  const ratio = (a: string, b: string) => {
    const lum = (hex: string) => {
      const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
      const l = c.map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
      return 0.2126 * (l[0] ?? 0) + 0.7152 * (l[1] ?? 0) + 0.0722 * (l[2] ?? 0);
    };
    const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
    return ((x ?? 0) + 0.05) / ((y ?? 0) + 0.05);
  };

  it('keeps colours that already read well', () => {
    expect(labelBackground('#1d4ed8')).toBe('#1d4ed8');
    expect(labelBackground('#facc15')).toBe('#facc15');
  });

  it('darkens mid-tones until the text reaches 4.5:1', () => {
    for (const hue of ['#0d9488', '#2f8f83', '#b6610f', '#16a34a', '#ea580c']) {
      const style = labelChipStyle(hue);
      const bg = String(style.backgroundColor);
      expect(ratio(bg, String(style.color))).toBeGreaterThanOrEqual(4.5);
    }
  });
});
