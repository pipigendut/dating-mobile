import { Profile } from '../../../../shared/types/profile';
import { groupFacts, membersOf, placeOfGroup } from '../groupFacts';

const group = (members: any[], distance: number = 5.4): Profile => ({
  id: 'g1',
  type: 'group',
  name: 'Weekend Hikers',
  age: 0,
  location: { city: 'Group', country: '', distance },
  height: 0,
  bio: '',
  interests: [],
  photos: [],
  verifiedAt: '',
  gender: 'other',
  members,
});

describe('membersOf', () => {
  it('takes first names, ages and photos in their order', () => {
    const members = membersOf(
      group([
        {
          id: 'm1',
          full_name: 'Rina Putri',
          age: 26,
          photos: [
            { url: 'b.jpg', sort_order: 1 },
            { url: 'a.jpg', sort_order: 0 },
          ],
        },
        { id: 'm2', full_name: 'Dewi', photos: [] },
      ])
    );
    expect(members).toEqual([
      { id: 'm1', firstName: 'Rina', age: 26, photos: ['a.jpg', 'b.jpg'] },
      { id: 'm2', firstName: 'Dewi', age: undefined, photos: [] },
    ]);
  });

  it('copes with missing data', () => {
    expect(membersOf(group([{ photos: [{ url: '' }, {}] }]))).toEqual([
      { id: '0', firstName: 'Member 1', age: undefined, photos: [] },
    ]);
    expect(membersOf({ ...group([]), members: undefined })).toEqual([]);
  });
});

describe('groupFacts', () => {
  it('says it is a double date, then lists up to four members', () => {
    const labels = groupFacts(
      group([
        { id: '1', full_name: 'Rina Putri', age: 26 },
        { id: '2', full_name: 'Dewi' },
        { id: '3', full_name: 'Ana' },
        { id: '4', full_name: 'Bima' },
        { id: '5', full_name: 'Citra' },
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
