import { useEventModeStore } from '../useEventModeStore';

// jest.mock is hoisted above the import; `mock*` names may be used inside it.
const mockStore: Record<string, string> = {};
jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async (k: string) => mockStore[k] ?? null),
  setItemAsync: jest.fn(async (k: string, v: string) => {
    mockStore[k] = v;
  }),
}));
const store = mockStore;

const KEY = 'event_button_position';
const initial = useEventModeStore.getState();

beforeEach(() => {
  for (const k of Object.keys(store)) delete store[k];
  useEventModeStore.setState(initial, true);
});

describe('useEventModeStore', () => {
  it('enters and leaves event mode', () => {
    useEventModeStore.getState().enter('ev-1');
    expect(useEventModeStore.getState().activeEventId).toBe('ev-1');
    useEventModeStore.getState().exit();
    expect(useEventModeStore.getState().activeEventId).toBeNull();
  });

  it('remembers where the button rests', async () => {
    useEventModeStore.getState().setPosition({ side: 'left', y: 0.25 });
    expect(JSON.parse(store[KEY])).toEqual({ side: 'left', y: 0.25 });

    useEventModeStore.setState(initial, true);
    await useEventModeStore.getState().initialize();
    expect(useEventModeStore.getState().position).toEqual({ side: 'left', y: 0.25 });
  });

  it.each([
    ['an unknown side', JSON.stringify({ side: 'top', y: 0.5 })],
    ['a position off the screen', JSON.stringify({ side: 'left', y: 3 })],
    ['something that is not JSON', '{oops'],
  ])('keeps the default for %s', async (_, saved) => {
    store[KEY] = saved;
    await useEventModeStore.getState().initialize();
    expect(useEventModeStore.getState().position).toEqual({ side: 'right', y: 0.7 });
  });
});
