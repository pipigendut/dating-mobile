import { alpha, contrast, eventTheme, shade, textOn } from '../theme';

describe('contrast', () => {
  it('is 21 for black on white and 1 for a color on itself, in either order', () => {
    expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21, 5);
    expect(contrast('#FFFFFF', '#000000')).toBeCloseTo(21, 5);
    expect(contrast('#E11D48', '#E11D48')).toBeCloseTo(1, 5);
  });

  it('accepts colors without # and in lower case', () => {
    expect(contrast('ffffff', '#000000')).toBeCloseTo(21, 5);
  });
});

describe('textOn', () => {
  it('picks the text color that reads better', () => {
    expect(textOn('#111827')).toBe('#FFFFFF');
    expect(textOn('#E11D48')).toBe('#FFFFFF');
    expect(textOn('#FDF2F8')).toBe('#111827');
    expect(textOn('#FACC15')).toBe('#111827');
  });

  it('meets WCAG AA for normal text on typical brand colors', () => {
    for (const bg of ['#E11D48', '#2563EB', '#16A34A', '#FACC15', '#FDF2F8', '#0F172A', '#7C3AED']) {
      expect(contrast(bg, textOn(bg))).toBeGreaterThanOrEqual(4.5);
    }
  });
});

describe('shade', () => {
  it('mixes toward white or black', () => {
    expect(shade('#000000', 0.5)).toBe('#808080');
    expect(shade('#FFFFFF', -0.5)).toBe('#808080');
    expect(shade('#e11d48', 0)).toBe('#E11D48');
    expect(shade('#123456', 1)).toBe('#FFFFFF');
    expect(shade('#123456', -1)).toBe('#000000');
  });

  it('leaves something that is not a color alone', () => {
    expect(shade('red', 0.5)).toBe('red');
  });
});

describe('alpha', () => {
  it('turns a hex color into rgba at the given opacity', () => {
    expect(alpha('#F59E0B', 0.16)).toBe('rgba(245,158,11,0.16)');
    expect(alpha('111827', 0.6)).toBe('rgba(17,24,39,0.6)');
  });

  it('leaves something that is not a color alone', () => {
    expect(alpha('red', 0.5)).toBe('red');
  });
});

describe('eventTheme', () => {
  it('builds a light theme on a light secondary color', () => {
    const t = eventTheme('#E11D48', '#FDF2F8');
    expect(t).toMatchObject({ primary: '#E11D48', onPrimary: '#FFFFFF', background: '#FDF2F8', text: '#111827', isDark: false });
    expect(t.surface).not.toBe(t.background);
  });

  it('builds a dark theme on a dark secondary color, with a lighter surface', () => {
    const t = eventTheme('#FACC15', '#0F172A');
    expect(t).toMatchObject({ onPrimary: '#111827', text: '#FFFFFF', isDark: true });
    expect(contrast(t.surface, '#FFFFFF')).toBeLessThan(contrast(t.background, '#FFFFFF'));
  });

  it('tints with the primary color and outlines in the onPrimary color', () => {
    const t = eventTheme('#F59E0B', '#1E1B4B');
    expect(t.primarySoft).toBe('rgba(245,158,11,0.16)');
    expect(t.onPrimaryBorder).toBe('rgba(17,24,39,0.6)');
  });

  it('uses primary as text only where it reads, else the text color', () => {
    expect(eventTheme('#F59E0B', '#1E1B4B').primaryText).toBe('#F59E0B');
    expect(eventTheme('#FACC15', '#FFFFFF').primaryText).toBe('#111827');
    expect(eventTheme('#2563EB', '#FFFFFF').primaryText).toBe('#2563EB');
  });
});
