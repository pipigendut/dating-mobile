import { apiMessage } from '../apiError';
import { codeOf, errorCode, newRequestId, requestIdOf } from '../requestId';

const id = '9ebf122f-a057-400f-82a5-95a3082d9e6b';

describe('apiMessage', () => {
  it('prefers the message from the server', () => {
    expect(apiMessage({ response: { status: 409, data: { message: 'The event is full' } } }, 'Could not join')).toBe('The event is full');
  });

  it('falls back when there is none', () => {
    expect(apiMessage(undefined, 'Could not join')).toBe('Could not join');
    expect(apiMessage({ response: { status: 400, data: { message: '' } } }, 'Could not join')).toBe('Could not join');
  });

  it("adds the error code of a failure on the server's side, to find it in the logs", () => {
    const err = { response: { status: 502, headers: { 'x-request-id': id }, data: { message: 'The payment could not be started' } } };
    expect(apiMessage(err, 'x')).toBe('The payment could not be started\n\nError code: 9ebf122f');
  });

  it('adds the code of a request that got no answer (the one it sent)', () => {
    const err = { message: 'Network Error', config: { headers: { 'X-Request-ID': id } } };
    expect(apiMessage(err, 'Could not join')).toBe('Could not join\n\nError code: 9ebf122f');
  });

  it("adds none to an answer about what the user did (4xx)", () => {
    expect(errorCode({ response: { status: 422, headers: { 'x-request-id': id } } })).toBeUndefined();
  });
});

describe('request ids', () => {
  it('are UUIDs, each new', () => {
    const a = newRequestId();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(newRequestId()).not.toBe(a);
  });

  it("take the server's id over the one sent", () => {
    expect(requestIdOf({ response: { headers: { 'x-request-id': 'server' } }, config: { headers: { 'X-Request-ID': 'sent' } } })).toBe('server');
  });
});

describe('codeOf', () => {
  it('is the start of the id for a failure on the server, none for a 4xx', () => {
    expect(codeOf(id, 500)).toBe('9ebf122f');
    expect(codeOf(id)).toBe('9ebf122f');
    expect(codeOf(id, 403)).toBeUndefined();
    expect(codeOf(undefined, 500)).toBeUndefined();
  });
});
