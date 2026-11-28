import type { EventResult } from '../../services/api/event';

export interface RankingRow {
  result: EventResult;
  mine: boolean;
  /** Places are skipped before this row: it is the viewer's, below the top. */
  afterGap: boolean;
}

/**
 * The rows of an event's ranking: the top, with the viewer's own place
 * marked where it falls, or added after a gap when it is below the top.
 */
export function rankingRows(items: EventResult[], mine?: EventResult): RankingRow[] {
  const isMine = (r: EventResult) => !!mine && r.person.entity_id === mine.person.entity_id;
  const rows = items.map((result) => ({ result, mine: isMine(result), afterGap: false }));
  if (mine && !rows.some((r) => r.mine)) {
    rows.push({ result: mine, mine: true, afterGap: true });
  }
  return rows;
}
