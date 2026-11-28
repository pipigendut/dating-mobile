import { Heart, Star, Zap } from 'lucide-react-native';

export interface PlanLook {
  gradient: [string, string];
  Icon: typeof Heart;
  /** A line under the plan's name; none for a plan the app does not know. */
  tagline?: string;
}

const LOOKS: Record<string, PlanLook> = {
  plus: { gradient: ['#EC4899', '#EF4444'], Icon: Heart, tagline: 'Like without limits.' },
  premium: { gradient: ['#9333EA', '#EC4899'], Icon: Star, tagline: 'More likes, more matches.' },
  ultimate: { gradient: ['#2563EB', '#9333EA'], Icon: Zap, tagline: 'Everything, plus Boosts.' },
};

const OTHER: PlanLook = { gradient: ['#9CA3AF', '#4B5563'], Icon: Star };

/** A plan's colours and icon, by its name. */
export function planLook(name: string | undefined): PlanLook {
  return LOOKS[(name ?? '').toLowerCase()] ?? OTHER;
}
