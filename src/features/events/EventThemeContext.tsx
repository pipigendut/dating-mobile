import React, { createContext, useContext } from 'react';

import type { EventDetail } from '../../services/api/event';
import { EventTheme, eventTheme } from './theme';

interface EventContextValue {
  event: EventDetail;
  theme: EventTheme;
}

const EventContext = createContext<EventContextValue | null>(null);

/** The event shown in event mode and its theme, for every screen inside it. */
export function EventProvider({ event, children }: { event: EventDetail; children: React.ReactNode }) {
  const theme = eventTheme(event.primary_color, event.secondary_color);
  return <EventContext.Provider value={{ event, theme }}>{children}</EventContext.Provider>;
}

export function useEventContext(): EventContextValue {
  const ctx = useContext(EventContext);
  if (!ctx) throw new Error('useEventContext must be used inside event mode');
  return ctx;
}
