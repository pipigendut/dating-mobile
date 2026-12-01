/** The card sections of ExpandedProfileModal: a titled section, chips, the basics and the interests. */
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Heart, Languages, MapPin, Ruler } from 'lucide-react-native';

import { Profile } from '../../../../shared/types/profile';
import { useTheme } from '../../../../shared/hooks/useTheme';
import { font, radius } from '../../../../shared/theme/theme';
import { GlassChip } from '../../../../shared/components/ui/Glass';
import { placeOf } from '../profileFacts';

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.section, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Text style={[styles.sectionTitle, { color: colors.textSecondary }]} accessibilityRole="header">
        {title}
      </Text>
      {children}
    </View>
  );
}

function Chip({ label, icon }: { label: string; icon?: React.ReactNode }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.chip, { backgroundColor: colors.surface2, borderColor: colors.border }]}>
      {icon}
      <Text style={[styles.chipText, { color: colors.text }]}>{label}</Text>
    </View>
  );
}

/** Where they are, what they look for, height and languages. */
export function Basics({ person }: { person: Profile }) {
  const { colors } = useTheme();
  const looking = [person.relationshipType, ...(person.lookingFor ?? [])].filter(
    (v, i, all): v is string => !!v && all.indexOf(v) === i
  );
  const place = placeOf(person);
  const icon = (Icon: typeof Heart) => <Icon size={15} color={colors.textSecondary} />;
  const items = [
    ...looking.map((l) => ({ key: `looking-${l}`, label: l, icon: icon(Heart) })),
    ...(person.height > 0 ? [{ key: 'height', label: `${person.height} cm`, icon: icon(Ruler) }] : []),
    ...(place ? [{ key: 'place', label: place, icon: icon(MapPin) }] : []),
    ...(person.languages ?? []).map((l) => ({ key: `language-${l}`, label: l, icon: icon(Languages) })),
  ];
  if (items.length === 0) return null;
  return (
    <Section title="Basics">
      <View style={styles.chips}>
        {items.map((item) => (
          <Chip key={item.key} label={item.label} icon={item.icon} />
        ))}
      </View>
    </Section>
  );
}

/** Their interests, the ones you share first and in red. */
export function Interests({
  interests,
  mine,
  sharesAny,
  firstName,
}: {
  interests: string[];
  mine: Set<string>;
  sharesAny: boolean;
  firstName?: string;
}) {
  const { colors } = useTheme();
  return (
    <Section title="Interests">
      <View style={styles.chips}>
        {interests.map((interest) =>
          mine.has(interest) ? (
            <GlassChip
              key={interest}
              label={interest}
              tone="shared"
              style={styles.sharedChip}
              textStyle={styles.sharedChipText}
            />
          ) : (
            <Chip key={interest} label={interest} />
          )
        )}
      </View>
      {sharesAny && (
        <Text style={[styles.note, { color: colors.textSecondary }]}>
          {firstName ? `Red ones you share with ${firstName}.` : 'Red ones you share.'}
        </Text>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  section: {
    padding: 18,
    gap: 12,
    borderRadius: radius.section,
    borderWidth: 1,
  },
  sectionTitle: {
    ...font('bold', 12),
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 12,
    borderRadius: radius.pill,
    borderWidth: 1,
  },
  chipText: {
    ...font('semibold', 14),
  },
  sharedChip: {
    height: 36,
    paddingHorizontal: 12,
  },
  sharedChipText: {
    ...font('bold', 14),
  },
  note: {
    ...font('medium', 13),
  },
});
