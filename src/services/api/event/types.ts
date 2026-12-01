/** Types the event API sends and takes: the Events screen, joining, and inside an event. */
import { PublicProfile } from '../../../shared/types/entity';
import { Page } from '../page';

export type EventStatus = 'published' | 'ongoing' | 'ended' | 'cancelled';
/**
 * visitor: not in the event and not invited, looking at a public event (or a
 * private one opened from its share link); they can request to join.
 */
export type EventRole = 'organizer' | 'participant' | 'invited' | 'visitor';

/** public: listed for everyone, who request to join. private: invitations and the share link. */
export type EventVisibility = 'public' | 'private';

/** Where the user's request to join stands; absent when they can request. */
export interface JoinRequestState {
  status: 'pending' | 'rejected';
  /** When a rejected person can ask again. */
  retry_at?: string;
}

export interface EventSummary {
  id: string;
  title: string;
  location: string;
  /** Where it happens ("Jakarta"), for the City filter. */
  city?: string;
  quota: number;
  cover_url?: string;
  starts_at: string;
  ends_at: string;
  status: EventStatus;
  visibility: EventVisibility;
  primary_color: string;
  secondary_color: string;
}

export interface EventDetail extends EventSummary {
  description: string;
  max_quota: number;
  participant_count: number;
  my_role: EventRole;
  invite_id?: string;
  /** A visitor's request, when pending or rejected within the cooldown. */
  my_request?: JoinRequestState;
  /** Requests waiting for an answer (organizers). */
  pending_requests: number;
  organizers: { user_id: string; name: string }[];
}

/** A part of the Events screen. An event is in the first that fits: mine (taking part or organizing), else invitations, else public. Past: your ended and cancelled events. */
export type EventSection = 'mine' | 'invitations' | 'public' | 'past';
export type EventWhen = '' | 'now' | 'today' | 'week' | 'month';

/** An event's card under Events. */
export interface EventListItem {
  event: EventSummary;
  participant_count: number;
  /** You organize it (Your events). */
  organizer: boolean;
  /** Your pending invitation (Invitations): accept or decline it. */
  invite_id?: string;
  invite_expires_at?: string;
  /** Your request to join (Public events), when you made one. */
  my_request?: JoinRequestState;
}

export interface EventsOverview {
  mine: Page<EventListItem>;
  invitations: Page<EventListItem>;
  public: Page<EventListItem>;
  past_total: number;
}

/** How a See all page narrows its section. */
export interface EventListFilter {
  q?: string;
  when?: EventWhen;
  city?: string;
  places_left?: boolean;
  /** Your events only. */
  role?: 'organizer' | 'participant';
}

// ---- inside an event ---------------------------------------------------------

export interface EventPersonCard {
  entity_id: string;
  user_id?: string;
  name: string;
  age: number;
  photo_url?: string;
  is_verified: boolean;
}

export interface EventParticipant extends EventPersonCard {
  type: string;
  joined_at: string;
  liked_by_me: boolean;
}

export interface EventMatch {
  match_id: string;
  matched_at: string;
  person: EventPersonCard;
  conversation_id?: string;
  last_message?: string;
  last_message_at?: string;
}

export interface EventProfile {
  entity_id: string;
  profile: PublicProfile;
  liked_by_me: boolean;
  /** Your chat with them, if you have one. */
  conversation_id?: string;
  /** You matched: only once the event has ended (matches are a surprise until then). */
  match?: EventMatch;
}

/** One of your chats in an event: with anyone taking part, no match needed. */
export interface EventChat {
  conversation_id: string;
  person: EventPersonCard;
  last_message?: string;
  last_message_at?: string;
  /** You matched (only once the event has ended). */
  matched: boolean;
  /** You can write: the event runs, or it ended and you matched. */
  open: boolean;
}

/** A match, for the organizers. */
export interface EventMatchPair {
  match_id: string;
  matched_at: string;
  a: EventPersonCard;
  b: EventPersonCard;
}

export interface EventMatchPairPage extends Page<EventMatchPair> {
  /** Matches in the whole event. */
  matches: number;
  /** Participants with at least one match. */
  with_match: number;
  participants: number;
}

export interface EventComment {
  id: string;
  parent_id?: string;
  body: string;
  created_at: string;
  author: EventPersonCard;
  can_delete: boolean;
  replies?: EventComment[];
}

export interface EventResult {
  rank: number;
  /** Null for a place whose count the viewer does not see (participants see the first two). */
  likes: number | null;
  person: EventPersonCard;
}

export interface EventResults {
  items: EventResult[];
  total: number;
  mine?: EventResult;
}

/** An organizer inviting one account by its username. */
export interface OrganizerInvite {
  id: string;
  status: 'pending' | 'accepted' | 'declined' | 'revoked';
  expired: boolean;
  created_at: string;
  expires_at: string;
  invitee?: { user_id: string; name: string };
}

/** A pending request to join, as organizers see it (with the requester's @username). */
export interface JoinRequest {
  id: string;
  created_at: string;
  via: 'list' | 'link' | 'code';
  user_id: string;
  entity_id: string;
  name: string;
  username: string;
  age: number;
  gender?: { name: string; icon: string };
  photo_url?: string;
  is_verified: boolean;
}

export interface JoinRequestFilter {
  q?: string;
  min_age?: number;
  max_age?: number;
  gender?: string;
}

export interface RequestDecision {
  approved: number;
  rejected: number;
  /** Approvals left pending: the event was full. */
  full: number;
}
