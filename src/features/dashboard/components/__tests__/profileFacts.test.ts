import { Profile } from '../../../../shared/types/profile';
import { factsFor, MAX_CHIPS, placeOf } from '../profileFacts';

const base: Profile = {
  id: 'p1',
  name: 'Ayu',
  age: 27,
  location: { city: 'Jakarta', country: 'Indonesia', distance: 3.4 },
  height: 0,
  bio: '',
  interests: [],
  photos: [],
  verifiedAt: '',
  gender: 'female',
};

describe('factsFor', () => {
  it('puts what they look for first, then height, languages and interests', () => {
    const facts = factsFor({
      ...base,
      relationshipType: 'Serious relationship',
      height: 165,
      languages: ['Indonesian', 'English', 'Javanese'],
      interests: ['Hiking', 'Coffee'],
    });
    expect(facts.map((f) => f.label)).toEqual([
      'Serious relationship',
      '165 cm',
      'Indonesian, English',
      'Hiking',
      'Coffee',
    ]);
  });

  it('falls back to lookingFor and leaves out what is unknown', () => {
    expect(factsFor({ ...base, lookingFor: ['Friends', 'Dating'] }).map((f) => f.label)).toEqual(['Friends']);
    expect(factsFor(base)).toEqual([]);
  });

  it('shows at most a few chips', () => {
    const facts = factsFor({ ...base, height: 170, interests: ['a', 'b', 'c', 'd', 'e', 'f'] });
    expect(facts).toHaveLength(MAX_CHIPS);
    expect(facts[0].kind).toBe('height');
  });
});

describe('placeOf', () => {
  it('joins the distance and the city', () => {
    expect(placeOf(base)).toBe('3 km away · Jakarta');
    expect(placeOf({ ...base, location: { ...base.location, distance: 0.4 } })).toBe('Less than 1 km away · Jakarta');
  });

  it('uses the country without a city, and leaves out what is unknown', () => {
    expect(placeOf({ ...base, location: { city: '', country: 'Indonesia', distance: 12 } })).toBe(
      '12 km away · Indonesia'
    );
    expect(placeOf({ ...base, location: { city: 'Bandung', country: '', distance: NaN } })).toBe('Bandung');
  });
});
