import { dataExportErrorMessage, dataExportFileName, dataExportService } from '../dataExport';

// jest.mock is hoisted above the import; `mock*` names may be used inside it.
const mockGet = jest.fn(async (_url: string, _config: unknown) => ({
  data: { generated_at: '2026-11-29T08:00:00Z', profile: { name: 'Raka' }, photos: [] },
}));
jest.mock('../../../lib/api', () => ({ __esModule: true, default: { get: (url: string, config: unknown) => mockGet(url, config) } }));

describe('dataExportService.download', () => {
  it('fetches the export with a long timeout and returns the file text', async () => {
    const text = await dataExportService.download();
    expect(mockGet).toHaveBeenCalledWith('/users/me/export', { timeout: 60_000 });
    expect(JSON.parse(text)).toEqual({ generated_at: '2026-11-29T08:00:00Z', profile: { name: 'Raka' }, photos: [] });
    expect(text).toContain('\n  "profile"');
  });
});

describe('dataExportFileName', () => {
  it('names the file after the local day', () => {
    expect(dataExportFileName(new Date(2026, 10, 29, 23, 59))).toBe('swipee-data-2026-11-29.json');
    expect(dataExportFileName(new Date(2027, 0, 5, 0, 0))).toBe('swipee-data-2027-01-05.json');
  });
});

describe('dataExportErrorMessage', () => {
  it('says how often a download is allowed when rate-limited', () => {
    const err = { response: { status: 429, data: { message: 'Too many requests, please slow down' } } };
    expect(dataExportErrorMessage(err)).toBe('You can download your data 3 times a day');
  });

  it("shows the server's message for other failures", () => {
    expect(dataExportErrorMessage({ response: { status: 500, data: { message: 'Could not prepare your data' } } })).toBe(
      'Could not prepare your data',
    );
  });

  it('has its own words when the server gave none', () => {
    expect(dataExportErrorMessage({ response: { status: 502, data: '<html>' } })).toBe('Could not download your data. Try again.');
  });

  it('tells a missing connection apart', () => {
    expect(dataExportErrorMessage(new Error('Network Error'))).toBe("Couldn't reach Swipee. Check your connection and try again.");
  });
});
