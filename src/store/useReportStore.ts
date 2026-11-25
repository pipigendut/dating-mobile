import { create } from 'zustand';

/** Who is being reported, and what to do once they are blocked. */
export interface ReportTarget {
  /** The entity ID of the user or group. */
  entityId: string;
  name?: string;
  isGroup?: boolean;
  /** Set when reporting from a chat, to attach its last messages. */
  conversationId?: string;
  /** They are from a chat that already ended (unmatch or deleted account). */
  endedChat?: boolean;
  /** Reported from inside an event: there is no blocking there. */
  eventId?: string;
  /** Reporting a comment in the event (its author is entityId). */
  commentId?: string;
  /** Runs when the report also blocked them (e.g. close the profile, lock the chat). */
  onBlocked?: () => void;
}

interface ReportState {
  target: ReportTarget | null;
  open: (target: ReportTarget) => void;
  close: () => void;
}

/** Opens the report sheet (mounted once at the app root) from anywhere. */
export const useReportStore = create<ReportState>((set) => ({
  target: null,
  open: (target) => set({ target }),
  close: () => set({ target: null }),
}));
