import { GrantedReward, promotionService, redeemErrorMessage, rewardLines, untilLabel } from '../promotion';

// jest.mock is hoisted above the import; `mock*` names may be used inside it.
const mockPost = jest.fn(async (_url: string, _body: unknown) => ({
  data: { promotion: 'Swipee Holiday Gift', description: 'On us.', rewards: [] },
}));
jest.mock('../../../lib/api', () => ({ __esModule: true, default: { post: (url: string, body: unknown) => mockPost(url, body) } }));
jest.mock('../../../store/useUserStore', () => ({ useUserStore: { getState: () => ({ refreshUser: jest.fn() }) } }));

beforeEach(() => mockPost.mockClear());

describe('promotionService.redeem', () => {
  it('posts the code and returns what it gave', async () => {
    const result = await promotionService.redeem('SWIPEE2026');
    expect(mockPost).toHaveBeenCalledWith('/promotions/redeem', { code: 'SWIPEE2026' });
    expect(result.promotion).toBe('Swipee Holiday Gift');
  });

  it('only trims: the server matches any case and spaces inside', async () => {
    await promotionService.redeem('  swipee 2026 \n');
    expect(mockPost).toHaveBeenCalledWith('/promotions/redeem', { code: 'swipee 2026' });
  });
});

describe('rewardLines', () => {
  const now = new Date(2026, 10, 28, 12);
  const until = new Date(2026, 11, 28, 12).toISOString();

  it('shows a plan with its days and until when it runs', () => {
    const rewards: GrantedReward[] = [{ kind: 'subscription', plan: 'Ultimate', days: 30, until }];
    expect(rewardLines(rewards, now)).toEqual([{ icon: 'plan', title: 'Ultimate · 30 days', detail: 'until 28 Dec' }]);
  });

  it('shows the plan the server says, even another than the code names', () => {
    const rewards: GrantedReward[] = [{ kind: 'subscription', plan: 'Ultimate', days: 1, until }];
    expect(rewardLines(rewards, now)[0].title).toBe('Ultimate · 1 day');
  });

  it('counts crushes and boosts, singular for one', () => {
    const rewards: GrantedReward[] = [
      { kind: 'consumable', item_type: 'crush', amount: 10 },
      { kind: 'consumable', item_type: 'boost', amount: 3 },
      { kind: 'consumable', item_type: 'boost', amount: 1 },
      { kind: 'consumable', item_type: 'crush', amount: 1 },
    ];
    expect(rewardLines(rewards, now)).toEqual([
      { icon: 'crush', title: '10 Crushes' },
      { icon: 'boost', title: '3 Boosts' },
      { icon: 'boost', title: '1 Boost' },
      { icon: 'crush', title: '1 Crush' },
    ]);
  });

  it('keeps the order of the response', () => {
    const rewards: GrantedReward[] = [
      { kind: 'consumable', item_type: 'boost', amount: 2 },
      { kind: 'subscription', plan: 'Plus', days: 7, until },
    ];
    expect(rewardLines(rewards, now).map((l) => l.icon)).toEqual(['boost', 'plan']);
  });
});

describe('untilLabel', () => {
  const now = new Date(2026, 10, 28, 12);

  it('is day and month for a date within half a year, also across New Year', () => {
    expect(untilLabel(new Date(2027, 0, 4, 12).toISOString(), now)).toBe('4 Jan');
  });

  it('adds the year further out, where the month alone could mean this year', () => {
    expect(untilLabel(new Date(2027, 10, 28, 12).toISOString(), now)).toBe('28 Nov 2027');
  });
});

describe('redeemErrorMessage', () => {
  const failed = (status: number) => ({ response: { status, data: { message: 'from server' } } });

  it.each([
    [404, "This code isn't valid or has expired"],
    [409, "You've already used this code"],
    [410, 'This code has been used up'],
    [429, 'Too many tries. Try again later.'],
    [400, 'Enter a code'],
  ])('maps %i', (status, message) => {
    expect(redeemErrorMessage(failed(status))).toBe(message);
  });

  it('has a general message for anything else from the server', () => {
    expect(redeemErrorMessage(failed(500))).toBe('Could not redeem the code. Try again.');
  });

  it('tells the user to check the connection when there was no response', () => {
    expect(redeemErrorMessage(new Error('Network Error'))).toBe("Couldn't reach Swipee. Check your connection and try again.");
  });
});
