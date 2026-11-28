import { Profile } from '../../../../shared/types/profile';
import type { PublicProfile } from '../../../../shared/types/entity';
import { groupFacts, membersOf, placeOfGroup } from '../groupFacts';

const member = (over: Partial<PublicProfile>): PublicProfile => ({
  id: 'm',
  entity_id: 'em',
  full_name: '',
  age: 0,
  bio: '',
  height_cm: 0,
  is_verified: false,
  distance_km: null,
  ...over,
});

const group = (members: PublicProfile[], distance: number = 5.4): Profile => ({
  id: 'g1',
  type: 'group',
  name: 'Weekend Hikers',
  age: 0,
  location: { city: 'Group', country: '', distance },
  height: 0,
  bio: '',
  interests: [],
  photos: [],
  gender: 'other',
  members,
});

describe('membersOf', () => {
  it('takes first names, ages and photos in the order sent', () => {
    const members = membersOf(
      group([
        member({
          id: 'm1',
          full_name: 'Rina Putri',
          age: 26,
          photos: [
            { id: 'p1', url: 'a.jpg', is_main: true },
            { id: 'p2', url: 'b.jpg', is_main: false },
          ],
        }),
        member({ id: 'm2', full_name: 'Dewi' }),
      ])
    );
    expect(members).toEqual([
      { id: 'm1', firstName: 'Rina', age: 26, photos: ['a.jpg', 'b.jpg'] },
      { id: 'm2', firstName: 'Dewi', age: undefined, photos: [] },
    ]);
  });

  it('names a member without a name by position, and has none without members', () => {
    expect(membersOf(group([member({ id: 'm1' })]))).toEqual([{ id: 'm1', firstName: 'Member 1', age: undefined, photos: [] }]);
    expect(membersOf({ ...group([]), members: undefined })).toEqual([]);
  });
});

describe('groupFacts', () => {
  it('says it is a double date, then lists up to four members', () => {
    const labels = groupFacts(
      group([
        member({ id: '1', full_name: 'Rina Putri', age: 26 }),
        member({ id: '2', full_name: 'Dewi' }),
        member({ id: '3', full_name: 'Ana' }),
        member({ id: '4', full_name: 'Bima' }),
        member({ id: '5', full_name: 'Citra' }),
      ])
    ).map((f) => f.label);
    expect(labels).toEqual(['Double date', 'Rina, 26', 'Dewi', 'Ana', 'Bima']);
  });
});

describe('placeOfGroup', () => {
  it('shows how far the group is', () => {
    expect(placeOfGroup(group([], 5.4))).toBe('5 km away');
    expect(placeOfGroup(group([], 0.3))).toBe('Less than 1 km away');
    expect(placeOfGroup(group([], NaN))).toBe('');
  });
});
