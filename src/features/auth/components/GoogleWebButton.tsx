import type { GoogleAccount } from '../services/googleAuth';

export interface GoogleWebButtonProps {
  onAccount: (account: GoogleAccount) => void;
  /** A smaller button, for a row in Settings. */
  compact?: boolean;
}

/** The phones use the app's own button and the native sign-in; nothing here. */
export default function GoogleWebButton(_props: GoogleWebButtonProps) {
  return null;
}
