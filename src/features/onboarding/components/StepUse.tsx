import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CalendarDays, Check, EyeOff, Flame } from 'lucide-react-native';

import { Button } from '../../../shared/components/ui/Button';
import { OnboardingHeader } from '../../../shared/components/ui/OnboardingHeader';
import { UserData } from '../../../shared/types/user';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, radius } from '../../../shared/theme/theme';
import { usePendingLinkStore } from '../../../store/usePendingLinkStore';

interface StepUseProps {
  userData: UserData;
  onNext: (data: Partial<UserData>) => void;
}

/**
 * What the user is here for: Swipe, Events, or both. Events only keeps them
 * out of Swipe (showInSwipe false), which Settings can change later. A sign-up
 * from an event link starts with Events picked.
 */
export default function StepUse({ userData, onNext }: StepUseProps) {
  const { colors } = useTheme();
  const fromEvent = usePendingLinkStore((s) => s.link?.kind === 'event_invite' || s.link?.kind === 'event');
  const [swipe, setSwipe] = useState(userData.showInSwipe ?? false);
  const [events, setEvents] = useState(userData.usesEvents ?? fromEvent);

  const choice = (
    on: boolean,
    toggle: () => void,
    Icon: typeof Flame,
    label: string,
    description: string,
  ) => (
    <TouchableOpacity
      onPress={toggle}
      activeOpacity={0.8}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: on }}
      accessibilityLabel={label}
      accessibilityHint={description}
      style={[
        styles.choice,
        on
          ? { backgroundColor: colors.primarySoft, borderColor: colors.primary }
          : { backgroundColor: colors.surface, borderColor: colors.border },
      ]}
    >
      <View style={[styles.icon, { backgroundColor: on ? colors.primarySoft : colors.surface2 }]}>
        <Icon size={22} color={on ? colors.primary : colors.textSecondary} strokeWidth={2.2} />
      </View>
      <View style={styles.text}>
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
        <Text style={[styles.description, { color: colors.textSecondary }]}>{description}</Text>
      </View>
      <View
        style={[
          styles.tick,
          on ? { backgroundColor: colors.primary, borderColor: colors.primary } : { borderColor: colors.textSecondary },
        ]}
      >
        {on && <Check size={14} color={colors.white} strokeWidth={3.4} />}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        {fromEvent && (
          <View style={[styles.from, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <CalendarDays size={18} color={colors.primary} strokeWidth={2.4} />
            <Text style={[styles.fromText, { color: colors.text }]}>You came from an event link</Text>
          </View>
        )}
        <OnboardingHeader
          title="What brings you to Swipee?"
          subtitle="Pick one or both. You can change it later in Settings."
        />
        <View style={styles.choices} accessibilityLabel="What you use Swipee for">
          {choice(swipe, () => setSwipe(!swipe), Flame, 'Swipe', 'Meet people nearby, anytime. People see your profile and can like you.')}
          {choice(
            events,
            () => setEvents(!events),
            CalendarDays,
            'Events',
            'Join events and meet the people there. Only people at the same event see you.',
          )}
          {events && !swipe && (
            <View style={[styles.hint, { backgroundColor: colors.surface2 }]} accessibilityRole="text">
              <EyeOff size={18} color={colors.textSecondary} strokeWidth={2.2} />
              <Text style={[styles.hintText, { color: colors.textSecondary }]}>
                You won&apos;t show up in Swipe. Turn it on anytime in Settings.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
      <View style={styles.footer}>
        <Button
          title="Continue"
          onPress={() => onNext({ showInSwipe: swipe, usesEvents: events })}
          disabled={!swipe && !events}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingTop: 18, paddingBottom: 24, gap: 22 },
  from: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: radius.section, borderWidth: 1 },
  fromText: { ...font('bold', 14), flex: 1 },
  choices: { gap: 12 },
  choice: { flexDirection: 'row', alignItems: 'flex-start', gap: 14, padding: 16, borderRadius: 22, borderWidth: 1.5 },
  icon: { width: 44, height: 44, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: 4 },
  label: { ...font('extrabold', 17) },
  description: { ...font('medium', 14, 20) },
  tick: { width: 24, height: 24, borderRadius: 8, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center', marginTop: 10 },
  hint: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 16 },
  hintText: { ...font('semibold', 13, 18), flex: 1 },
  footer: { paddingTop: 12, paddingBottom: 16 },
});
