import { parseAnnouncementTarget } from '../announcementTarget';

const EVENT_ID = '3f2c8a1e-9b4d-4c6e-8f10-2a3b4c5d6e7f';

describe('parseAnnouncementTarget', () => {
  it('knows each in-app screen', () => {
    expect(parseAnnouncementTarget('app://events')).toEqual({ kind: 'events' });
    expect(parseAnnouncementTarget('app://plans')).toEqual({ kind: 'plans' });
    expect(parseAnnouncementTarget('app://likes')).toEqual({ kind: 'likes' });
    expect(parseAnnouncementTarget('app://redeem')).toEqual({ kind: 'redeem' });
    expect(parseAnnouncementTarget('app://profile')).toEqual({ kind: 'profile' });
  });

  it('opens one event by its id', () => {
    expect(parseAnnouncementTarget(`app://event/${EVENT_ID}`)).toEqual({ kind: 'event', eventId: EVENT_ID });
  });

  it('opens an https link as given', () => {
    expect(parseAnnouncementTarget('https://swipee.app/news?id=4#top')).toEqual({ kind: 'url', url: 'https://swipee.app/news?id=4#top' });
    expect(parseAnnouncementTarget('https://swipee.app')).toEqual({ kind: 'url', url: 'https://swipee.app' });
  });

  it('has no button for no target', () => {
    expect(parseAnnouncementTarget(null)).toBeNull();
    expect(parseAnnouncementTarget(undefined)).toBeNull();
    expect(parseAnnouncementTarget('')).toBeNull();
  });

  it('has no button for a target this version does not know', () => {
    expect(parseAnnouncementTarget('app://chats')).toBeNull();
    expect(parseAnnouncementTarget('app://events/')).toBeNull();
    expect(parseAnnouncementTarget('APP://events')).toBeNull();
    expect(parseAnnouncementTarget('swipee://events')).toBeNull();
    expect(parseAnnouncementTarget('toString')).toBeNull();
  });

  it('has no button for a malformed event or link', () => {
    expect(parseAnnouncementTarget('app://event/')).toBeNull();
    expect(parseAnnouncementTarget('app://event/not-a-uuid')).toBeNull();
    expect(parseAnnouncementTarget(`app://event/${EVENT_ID}/chat`)).toBeNull();
    expect(parseAnnouncementTarget('http://swipee.app')).toBeNull();
    expect(parseAnnouncementTarget('https://')).toBeNull();
    expect(parseAnnouncementTarget('https://swipee app')).toBeNull();
    expect(parseAnnouncementTarget('javascript:alert(1)')).toBeNull();
  });
});
