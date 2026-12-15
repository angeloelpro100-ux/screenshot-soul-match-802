import { describe, expect, it } from 'vitest';
import { daysTogether, musicStart, musicVolume, giftSchema, demoGift, slideNames } from '@/lib/wrapped';
describe('Wrapped rules', () => {
 it('counts complete days since the relationship began', () => { expect(daysTogether('2026-01-01', new Date('2026-01-11T15:00:00Z'))).toBe(10); });
 it('does not count negative days', () => { expect(daysTogether('2027-01-01', new Date('2026-01-01'))).toBe(0); });
 it('starts music at the configured second', () => { expect(musicStart(45, 200)).toBe(45); });
 it('keeps a start beyond the song length inside playable audio', () => { expect(musicStart(300, 120)).toBeCloseTo(119.9); });
 it('silence overrides the music volume', () => { expect(musicVolume(true, false)).toBe(0); expect(musicVolume(true, true)).toBe(0); });
 it('ducks music during voice and restores it afterward', () => { expect(musicVolume(false, true)).toBe(.12); expect(musicVolume(false, false)).toBe(.65); });
 it('accepts the requested 19 photo album', () => { expect(giftSchema.safeParse({ ...demoGift, photos: Array.from({ length: 19 }, () => ({ url: '', caption: '' })) }).success).toBe(true); });
 it('rejects an oversized album', () => { expect(giftSchema.safeParse({ ...demoGift, photos: Array.from({ length: 31 }, () => ({ url: '', caption: '' })) }).success).toBe(false); });
 it('requires both names before publishing', () => { expect(giftSchema.safeParse({ ...demoGift, recipient: '' }).success).toBe(false); expect(giftSchema.safeParse({ ...demoGift, sender: '' }).success).toBe(false); });
 it('places the single album directly before the final letter', () => { expect(slideNames.slice(-2)).toEqual(['Nuestro álbum', 'Mi carta']); });
});
