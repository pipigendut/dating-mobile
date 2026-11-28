import { mapEntityToProfile, mapUserResponseToData } from '../userMapper';

describe('mapUserResponseToData', () => {
  it('maps the API user (snake_case)', () => {
    const user = mapUserResponseToData({
      id: 'u1',
      entity_id: 'e1',
      full_name: 'Ayu Lestari',
      height_cm: 165,
      relationship_type: { id: 'r1', name: 'Long-term partner' },
      photos: [{ id: 'p1', url: 'a.jpg', is_main: true }],
      subscription: { plan_id: 'pl', plan_name: 'Premium', started_at: 's', expired_at: 'x', is_active: true },
      consumables: [{ item_type: 'crush', amount: 2 }],
    });
    expect(user).toMatchObject({
      id: 'u1',
      entityId: 'e1',
      fullName: 'Ayu Lestari',
      heightCm: 165,
      relationshipType: { id: 'r1', name: 'Long-term partner' },
      photos: [{ id: 'p1', url: 'a.jpg', isMain: true }],
      subscription: { planId: 'pl', planName: 'Premium', startedAt: 's', expiredAt: 'x', isActive: true },
      consumables: [{ itemType: 'crush', amount: 2 }],
    });
  });

  it('leaves out fields the response does not carry', () => {
    expect(mapUserResponseToData({ id: 'u1' })).toEqual({ id: 'u1' });
  });
});

describe('mapEntityToProfile', () => {
  it('maps an entity with its user', () => {
    const profile = mapEntityToProfile({
      id: 'e1',
      user: {
        id: 'u1',
        full_name: 'Bima',
        age: 30,
        location_city: 'Bandung',
        height_cm: 178,
        is_verified: true,
        distance_km: 4,
        relationship_type: { name: 'New friends' },
        photos: [
          { url: 'b.jpg', sort_order: 1 },
          { url: 'a.jpg', sort_order: 0 },
        ],
      },
    });
    expect(profile).toMatchObject({
      id: 'e1',
      userId: 'u1',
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

  it('has no distance when the server knows none', () => {
    expect(mapEntityToProfile({ id: 'e1', user: { id: 'u1', full_name: 'Bima', distance_km: null } })?.location.distance).toBeNull();
  });

  it('takes a group\'s distance from its first member', () => {
    const group = mapEntityToProfile({ id: 'g1', type: 'group', group: { name: 'G', members: [{ id: 'u1', distance_km: 7 }] } });
    expect(group?.location.distance).toBe(7);
  });

  it('maps a group member, which is a user object itself', () => {
    expect(mapEntityToProfile({ id: 'u2', full_name: 'Dewi', photos: [] })).toMatchObject({
      id: 'u2',
      name: 'Dewi',
      verified: false,
    });
  });
});
