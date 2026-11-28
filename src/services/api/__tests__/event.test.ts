import { apiMessage, mergeParticipantPages } from '../event';
import { nextPageOf, Page } from '../page';

// The API client is not needed for the pure helpers (jest.mock is hoisted).
jest.mock('../../../lib/api', () => ({ __esModule: true, default: {} }));

const page = <T>(items: T[], n: number, total: number, size = 2): Page<T> => ({ items, page: n, page_size: size, total });
const person = (id: string) => ({ entity_id: id, name: id });

describe('nextPageOf', () => {
  it('asks for the next page while there is more', () => {
    expect(nextPageOf(page([1, 2], 1, 5))).toBe(2);
    expect(nextPageOf(page([3, 4], 2, 5))).toBe(3);
  });

  it('stops at the last page, including an exactly full one and an empty list', () => {
    expect(nextPageOf(page([5], 3, 5))).toBeUndefined();
    expect(nextPageOf(page([3, 4], 2, 4))).toBeUndefined();
    expect(nextPageOf(page([], 1, 0))).toBeUndefined();
  });
});

describe('mergeParticipantPages', () => {
  it('joins the pages in order', () => {
    const merged = mergeParticipantPages([page([person('a'), person('b')], 1, 4), page([person('c'), person('d')], 2, 4)]);
    expect(merged.map((p) => p.entity_id)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('keeps the first of someone shifted onto the next page by a new joiner', () => {
    // "b" was last on page 1; a new person joined, pushing "b" to page 2.
    const merged = mergeParticipantPages([page([person('a'), person('b')], 1, 5), page([person('b'), person('c')], 2, 5)]);
    expect(merged.map((p) => p.entity_id)).toEqual(['a', 'b', 'c']);
  });

  it('is empty before anything loaded', () => {
    expect(mergeParticipantPages(undefined)).toEqual([]);
  });
});

describe('apiMessage', () => {
  it('prefers the message from the server', () => {
    expect(apiMessage({ response: { data: { message: 'The event is full' } } }, 'Could not join')).toBe('The event is full');
  });

  it('falls back when there is none', () => {
    expect(apiMessage(new Error('Network Error'), 'Could not join')).toBe('Could not join');
    expect(apiMessage(undefined, 'Could not join')).toBe('Could not join');
    expect(apiMessage({ response: { data: { message: '' } } }, 'Could not join')).toBe('Could not join');
  });
});
