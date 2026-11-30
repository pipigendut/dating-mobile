import { userService } from '../../services/api/user';
import { useNotificationStore } from '../useNotificationStore';

jest.mock('../../services/api/user', () => ({
  userService: {
    getNotificationSettings: jest.fn(),
    updateNotificationSetting: jest.fn(),
  },
}));
jest.mock('../useUserStore', () => ({
  useUserStore: { getState: () => ({ isLoggedIn: true }) },
}));

const kind = (type: string, isEnable: boolean, isUserEnable: boolean) => ({
  id: `id-${type}`,
  type,
  title: type,
  description: '',
  is_enable: isEnable,
  is_user_enable: isUserEnable,
});

describe('enableAllKinds', () => {
  it('turns on every kind the server offers that the user has off', async () => {
    (userService.getNotificationSettings as jest.Mock).mockResolvedValue([
      kind('new_message', true, false),
      kind('new_match', true, true),
      kind('new_like', true, false),
      // Switched off for everyone by the server: left as it is.
      kind('new_crush', false, false),
    ]);
    (userService.updateNotificationSetting as jest.Mock).mockResolvedValue(undefined);

    await useNotificationStore.getState().enableAllKinds();

    expect((userService.updateNotificationSetting as jest.Mock).mock.calls.sort()).toEqual([
      ['id-new_like', true],
      ['id-new_message', true],
    ]);
    const on = useNotificationStore.getState().settings.filter((s) => s.is_user_enable).map((s) => s.type);
    expect(on.sort()).toEqual(['new_like', 'new_match', 'new_message']);
  });
});
