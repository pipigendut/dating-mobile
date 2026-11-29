import React, { useState } from 'react';
import { View, Text, StyleSheet, type LayoutChangeEvent } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Heart, UserRound } from 'lucide-react-native';
import { font, glass, radius } from '../../../shared/theme/theme';

/** The splash screen's red into magenta, the same in both themes. */
const BRAND_GRADIENT = ['#F2512F', '#E3304A', '#C81860'] as const;
const HEART_RED = '#E11D48';
const MAX_CARD_HEIGHT = 190;
/** The front card is white; its silhouette and lines are a soft brand pink. */
const CARD_INK = '#F2A3B0';

type Props = {
  topInset: number;
};

/**
 * The landing's top: the brand and a stack of anonymous profile cards. It
 * takes the height the sign-in buttons leave, and the cards fit in it.
 */
export function LandingHero({ topInset }: Props) {
  const [stageHeight, setStageHeight] = useState(0);
  const onStageLayout = (e: LayoutChangeEvent) => setStageHeight(e.nativeEvent.layout.height);

  const cardHeight = Math.min(MAX_CARD_HEIGHT, Math.round(stageHeight * 0.62));
  const cardWidth = Math.round(cardHeight * 0.72);

  return (
    <LinearGradient
      colors={BRAND_GRADIENT}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.hero, { paddingTop: topInset + 10 }]}
    >
      <View style={styles.glow} />

      <View style={styles.brandRow}>
        <View style={styles.brandMark}>
          <Heart size={18} color={HEART_RED} fill={HEART_RED} strokeWidth={1.5} />
        </View>
        <Text style={styles.brandName} accessibilityRole="header">Swipee</Text>
      </View>

      <View style={styles.stage} onLayout={onStageLayout} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {cardHeight > 0 && (
          <View style={{ width: cardWidth, height: cardHeight }}>
            <View style={[styles.backCard, { transform: [{ translateX: -cardWidth * 0.3 }, { rotate: '-11deg' }] }]} />
            <View style={[styles.backCard, { transform: [{ translateX: cardWidth * 0.3 }, { rotate: '9deg' }] }]} />
            <View style={styles.card}>
              <View style={styles.avatar}>
                <UserRound size={Math.round(cardWidth * 0.42)} color={CARD_INK} strokeWidth={1.4} />
              </View>
              <View style={styles.cardInfo}>
                <View style={[styles.line, { width: '62%' }]} />
                <View style={[styles.line, styles.lineShort, { width: '38%' }]} />
              </View>
            </View>
          </View>
        )}
      </View>

      <Text style={styles.tagline}>Find your perfect match</Text>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  hero: {
    flex: 1,
    borderBottomLeftRadius: radius.card,
    borderBottomRightRadius: radius.card,
    overflow: 'hidden',
    paddingBottom: 18,
  },
  glow: {
    position: 'absolute',
    width: 260,
    height: 260,
    top: -90,
    right: -80,
    borderRadius: 999,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  brandMark: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: glass.content,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandName: {
    ...font('extrabold', 24, 30),
    letterSpacing: -0.5,
    color: glass.content,
  },
  stage: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backCard: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
  },
  card: {
    flex: 1,
    borderRadius: 20,
    backgroundColor: glass.content,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.18,
    shadowRadius: 20,
    elevation: 8,
  },
  avatar: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cardInfo: {
    paddingHorizontal: 16,
    paddingBottom: 18,
    gap: 7,
  },
  line: {
    height: 10,
    borderRadius: radius.pill,
    backgroundColor: CARD_INK,
  },
  lineShort: {
    height: 8,
    opacity: 0.55,
  },
  tagline: {
    ...font('semibold', 15),
    textAlign: 'center',
    color: glass.contentSecondary,
  },
});
