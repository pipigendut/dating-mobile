import type { OwnProfile, PublicProfile } from '../../shared/types/entity';
import { mapEntityToProfile, mapPublicProfile, mapUserResponseToData } from '../userMapper';

const own: OwnProfile = {
  id: 'u1',
  entity_id: 'e1',
  email: 'ayu@example.com',
  username: 'ayu.lestari',
  username_next_change_at: '2026-12-30T10:00:00Z',
  status: 'active',
  full_name: 'Ayu Lestari',
  date_of_birth: '1998-01-01T00:00:00Z',
  age: 28,
  bio: '',
  height_cm: 165,
  relationship_type: { id: 'r1', name: 'Long-term partner', icon: '💞' },
  interested_genders: [],
  interests: [],
  languages: [],
  photos: [{ id: 'p1', url: 'a.jpg', is_main: true }],
  show_in_swipe: false,
  created_at: 'c',
  updated_at: 'u',
  subscription: { plan_id: 'pl', plan_name: 'Premium', started_at: 's', expired_at: 'x', is_active: true },
  consumables: [{ item_type: 'crush', amount: 2 }],
};

const person = (over: Partial<PublicProfile> = {}): PublicProfile => ({
  id: 'u2',
  entity_id: 'e2',
  full_name: 'Bima',
  age: 30,
  bio: '',
  height_cm: 178,
  is_verified: true,
  distance_km: 4,
  ...over,
});

describe('mapUserResponseToData', () => {
  it('maps the own profile (snake_case)', () => {
    expect(mapUserResponseToData(own)).toMatchObject({
      id: 'u1',
      entityId: 'e1',
      username: 'ayu.lestari',
      usernameNextChangeAt: '2026-12-30T10:00:00Z',
      fullName: 'Ayu Lestari',
      age: 28,
      heightCm: 165,
      relationshipType: { id: 'r1', name: 'Long-term partner' },
      photos: [{ id: 'p1', url: 'a.jpg', isMain: true }],
      showInSwipe: false,
      subscription: { planId: 'pl', planName: 'Premium', startedAt: 's', expiredAt: 'x', isActive: true },
      consumables: [{ itemType: 'crush', amount: 2 }],
    });
  });

  it('has no subscription without a running one', () => {
    expect(mapUserResponseToData({ ...own, subscription: undefined }).subscription).toBeUndefined();
  });
});

describe('mapEntityToProfile', () => {
  it('maps an entity with its user, photos in the order sent', () => {
    const profile = mapEntityToProfile({
      id: 'e2',
      type: 'user',
      user: person({
        location_city: 'Bandung',
        relationship_type: { id: 'r2', name: 'New friends', icon: '' },
        photos: [{ id: 'p1', url: 'a.jpg', is_main: true }, { id: 'p2', url: 'b.jpg', is_main: false }],
      }),
    });
    expect(profile).toMatchObject({
      id: 'e2',
      userId: 'u2',
      name: 'Bima',
      age: 30,
      location: { city: 'Bandung', country: '', distance: 4 },
      height: 178,
      verified: true,
      lookingFor: ['New friends'],
      photos: ['a.jpg', 'b.jpg'],
      type: 'user',
    });
  });

  it('has no distance when the server knows none, and a placeholder photo without photos', () => {
    const profile = mapEntityToProfile({ id: 'e2', type: 'user', user: person({ distance_km: null }) });
    expect(profile?.location.distance).toBeNull();
    expect(profile?.photos).toHaveLength(1);
  });

  it("takes a group's distance from its first member", () => {
    const group = mapEntityToProfile({
      id: 'g1',
      type: 'group',
      group: { id: 'gr', entity_id: 'g1', name: 'G', created_by: 'u2', members: [person({ distance_km: 7 })] },
    });
    expect(group?.location.distance).toBe(7);
    expect(group?.members).toHaveLength(1);
  });

  it('is null for an entity without its user or group', () => {
    expect(mapEntityToProfile({ id: 'e9', type: 'user' })).toBeNull();
  });
});

describe('mapPublicProfile', () => {
  it("maps a group member, by the member's own entity", () => {
    expect(mapPublicProfile(person({ full_name: 'Dewi', is_verified: false }))).toMatchObject({ id: 'e2', name: 'Dewi', verified: false });
  });

  it('reads the gender from its name', () => {
    expect(mapPublicProfile(person({ gender: { id: 'g', name: 'Female', icon: '' } })).gender).toBe('female');
    expect(mapPublicProfile(person({ gender: { id: 'g', name: 'Non-binary', icon: '' } })).gender).toBe('other');
  });
});
