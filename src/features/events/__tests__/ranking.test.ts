import { rankingRows } from '../ranking';
import type { EventResult } from '../../../services/api/event';

const result = (rank: number, id: string): EventResult => ({
  rank,
  likes: 20 - rank,
  person: { entity_id: id, name: id, age: 25, is_verified: false },
});

const top = [result(1, 'ayu'), result(2, 'dimas'), result(3, 'sari')];

describe('rankingRows', () => {
  it('marks your place in the top where it falls, once', () => {
    const rows = rankingRows(top, result(2, 'dimas'));
    expect(rows.map((r) => [r.result.person.entity_id, r.mine, r.afterGap])).toEqual([
      ['ayu', false, false],
      ['dimas', true, false],
      ['sari', false, false],
    ]);
  });

  it('adds your place after a gap when you are below the top', () => {
    const rows = rankingRows(top, result(14, 'you'));
    expect(rows).toHaveLength(4);
    expect(rows[3]).toMatchObject({ mine: true, afterGap: true, result: { rank: 14 } });
    expect(rows.slice(0, 3).every((r) => !r.mine)).toBe(true);
  });

  it('shows just the top to someone who is not ranked', () => {
    expect(rankingRows(top).every((r) => !r.mine && !r.afterGap)).toBe(true);
  });
});
