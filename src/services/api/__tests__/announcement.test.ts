import { announcementService } from '../announcement';

// jest.mock is hoisted above the import; `mock*` names may be used inside it.
const mockGet = jest.fn(async (_url: string) => ({
  data: [{ id: 'a1', title: 'Events are here', body: 'Join one.', image_url: null, cta_label: 'See events', cta_target: 'app://events' }],
}));
const mockPost = jest.fn(async (_url: string) => ({ data: undefined }));
jest.mock('../../../lib/api', () => ({
  __esModule: true,
  default: { get: (url: string) => mockGet(url), post: (url: string) => mockPost(url) },
}));

beforeEach(() => {
  mockGet.mockClear();
  mockPost.mockClear();
});

describe('announcementService', () => {
  it('gets the announcements due now', async () => {
    const due = await announcementService.getDue();
    expect(mockGet).toHaveBeenCalledWith('/announcements');
    expect(due.map((a) => a.id)).toEqual(['a1']);
  });

  it('marks one announcement seen', async () => {
    await announcementService.markSeen('a1');
    expect(mockPost).toHaveBeenCalledWith('/announcements/a1/seen');
  });
});
