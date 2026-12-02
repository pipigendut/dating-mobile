import { isAlreadyReported } from '../report';

jest.mock('../../../lib/api', () => ({ __esModule: true, default: {} }));
jest.mock('../block', () => ({ useRefreshAfterBlockChange: () => () => {} }));

const failure = (status: number, code?: string) => ({ response: { status, data: { errors: code ? { code } : undefined } } });

describe('isAlreadyReported', () => {
  it('is the 409 already_reported answer only', () => {
    expect(isAlreadyReported(failure(409, 'already_reported'))).toBe(true);
    expect(isAlreadyReported(failure(409, 'request_cooldown'))).toBe(false);
    expect(isAlreadyReported(failure(400, 'already_reported'))).toBe(false);
    expect(isAlreadyReported(new Error('offline'))).toBe(false);
    expect(isAlreadyReported(undefined)).toBe(false);
  });
});
