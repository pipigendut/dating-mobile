/** One page of a paginated list, as the API returns it. */
export interface Page<T> {
  items: T[];
  page: number;
  page_size: number;
  total: number;
}

/** The page after `last`, or undefined when everything is loaded. */
export function nextPageOf<T>(last: Page<T>): number | undefined {
  return last.page * last.page_size < last.total ? last.page + 1 : undefined;
}
