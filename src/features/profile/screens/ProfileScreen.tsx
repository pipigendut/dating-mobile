import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, Image, ScrollView, TouchableOpacity, Modal, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Settings as SettingsIcon, ShieldCheck, ChevronRight, Zap, Star, Check, BadgeCheck, Lock, Users, Crown, Eye, Ticket } from 'lucide-react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useUserStore } from '../../../store/useUserStore';
import { usePlans, useSubscriptionStatus } from '../../../services/api/monetization';
import { SubscriptionStatusPill } from '../../payments/components/SubscriptionStatus';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font, glass, radius, VERIFIED_BLUE } from '../../../shared/theme/theme';
import { GlassButton } from '../../../shared/components/ui/Glass';
import { DEFAULT_IMAGES } from '../../../shared/constants/images';
import { getImageSource } from '../../../shared/utils/image';
import { Profile } from '../../../shared/types/profile';
import { useTabBarSpace } from '../../../app/navigation/FloatingTabBar';

// Modals
import BoostModal from '../components/BoostModal';
import CrushModal from '../components/CrushModal';
import { SubscriptionModal } from '../../dashboard/components/SubscriptionModal';
import VerifyAccountModal from '../components/VerifyAccountModal';
import RedeemCodeModal from '../components/RedeemCodeModal';
import ExpandedProfileModal from '../../dashboard/components/ExpandedProfileModal';
import UsernameChip from '../components/UsernameChip';

export default function ProfileScreen() {
  const navigation = useNavigation<any>();
  const { colors, isDark } = useTheme();
  const tabBarSpace = useTabBarSpace();
  const { userData } = useUserStore();
  const { data: plans } = usePlans();
  const { data: status } = useSubscriptionStatus();
  const running = status?.subscription;
  const [showBoost, setShowBoost] = useState(false);
  const [showCrush, setShowCrush] = useState(false);
  const [showSubscription, setShowSubscription] = useState(false);
  const [showVerify, setShowVerify] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showRedeem, setShowRedeem] = useState(false);

  const boostCount = userData.consumables?.find((c) => c.itemType === 'boost')?.amount || 0;
  const crushCount = userData.consumables?.find((c) => c.itemType === 'crush')?.amount || 0;
  const isVerified = !!userData.verifiedAt;
  const mainPhoto = (userData.photos?.find(p => p.isMain) || userData.photos?.[0])?.url;
  const planLabel = userData.subscription?.isActive && userData.subscription.planName
    ? userData.subscription.planName.toUpperCase()
    : 'FREE';
  const canUpgrade = !userData.subscription?.isActive || userData.subscription?.planName?.toLowerCase() !== 'ultimate';

  const amberTile = colors.amberSoft;
  const blueTile = colors.crushSoft;
  const blueIcon = colors.crushText;

  /** The user's own card the way others open it. */
  const ownProfile = useMemo<Profile>(() => {
    const photos = [...(userData.photos ?? [])]
      .sort((a, b) => Number(b.isMain) - Number(a.isMain))
      .map((p) => p.url);
    return {
      id: userData.entityId || userData.id || '',
      userId: userData.id,
      name: userData.fullName || '',
      age: userData.age || 0,
      // The distance to yourself means nothing; a non-finite one is left out.
      location: { city: userData.locationCity || '', country: userData.locationCountry || '', distance: NaN },
      height: userData.heightCm || 0,
      bio: userData.bio || '',
      interests: userData.interests?.map((i) => `${i.icon ?? ''} ${i.name}`.trim()) ?? [],
      photos: photos.length > 0 ? photos : [DEFAULT_IMAGES.USER_AVATAR],
      verifiedAt: userData.verifiedAt || '',
      verified: !!userData.verifiedAt,
      languages: userData.languages?.map((l) => l.name) ?? [],
      lookingFor: userData.relationshipType?.name ? [userData.relationshipType.name] : [],
      gender: (userData.gender?.name?.toLowerCase() ?? 'other') as Profile['gender'],
      type: 'user',
    };
  }, [userData]);

  const getFeatureValue = (planName: string, featureKey: string) => {
    const plan = plans?.find(p => p.name.toLowerCase() === planName.toLowerCase());
    if (!plan) return false;
    const feature = plan.features?.find(f => f.feature_key === featureKey);
    if (!feature) return false;

    if (feature.is_consumable && feature.amount > 0) {
      return `${feature.amount}/mo`;
    }
    return true;
  };

  const benefits = [
    { label: 'Unlimited Likes', key: 'unlimited_likes' },
    { label: 'See Who Likes', key: 'see_likes' },
    { label: 'Free Boost', key: 'monthly_boost' },
    { label: 'Free Crush', key: 'monthly_crush' },
    { label: 'Rewind', key: 'rewind' },
    { label: 'Send Photos', key: 'send_photos' },
    { label: 'Hide Ads', key: 'hide_ads' },
  ].map(item => ({
    label: item.label,
    plus: getFeatureValue('Plus', item.key),
    premium: getFeatureValue('Premium', item.key),
    ultimate: getFeatureValue('Ultimate', item.key),
  }));

  const renderBenefit = (value: string | boolean) =>
    typeof value === 'boolean' ? (
      value ? <Check size={14} color={colors.text} /> : <Lock size={14} color={colors.textSecondary} />
    ) : (
      <Text style={[styles.rowText, { color: colors.text }]}>{value}</Text>
    );

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace }]}
        showsVerticalScrollIndicator={false}
      >
        {/* The user's own card, as others see it */}
        <View style={[styles.hero, { backgroundColor: colors.surface2 }]}>
          <Image
            source={getImageSource(mainPhoto, DEFAULT_IMAGES.USER_AVATAR)}
            style={StyleSheet.absoluteFill}
            accessibilityLabel="Your main photo"
          />
          <LinearGradient
            colors={['rgba(0,0,0,0.45)', 'rgba(0,0,0,0)']}
            style={styles.shadeTop}
            pointerEvents="none"
          />
          <LinearGradient
            colors={['rgba(0,0,0,0)', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.88)']}
            locations={[0, 0.32, 1]}
            style={styles.shadeBottom}
            pointerEvents="none"
          />
          <View style={styles.heroTop}>
            <GlassButton onPress={() => navigation.navigate('Settings')} accessibilityLabel="Settings">
              <SettingsIcon size={20} color={glass.content} />
            </GlassButton>
          </View>
          <View style={styles.heroBottom}>
            <View>
              <View style={styles.nameRow}>
                <Text style={styles.heroName} numberOfLines={1}>
                  {userData.fullName}{userData.age ? `, ${userData.age}` : ''}
                </Text>
                {isVerified && <BadgeCheck size={24} color={glass.content} fill={VERIFIED_BLUE} />}
              </View>
              {!!userData.username && <UsernameChip username={userData.username} />}
              <Text style={styles.heroHint}>Others see your card without your username.</Text>
            </View>
            <View style={styles.heroActions}>
              <TouchableOpacity
                style={[styles.heroButton, styles.editButton, { backgroundColor: colors.primary }]}
                onPress={() => navigation.navigate('EditProfile')}
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                activeOpacity={0.85}
              >
                <Text style={styles.heroButtonText}>Edit profile</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.heroButton, styles.previewButton]}
                onPress={() => setShowPreview(true)}
                accessibilityRole="button"
                accessibilityLabel="Preview your profile"
                activeOpacity={0.75}
              >
                <Eye size={16} color={glass.content} />
                <Text style={styles.heroButtonText}>Preview</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Premium */}
        <View style={[styles.card, styles.premiumCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {isDark && (
            <LinearGradient
              colors={['#3A2A0C', colors.surface]}
              locations={[0, 0.7]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
              pointerEvents="none"
            />
          )}
          <View style={styles.premiumHeader}>
            <View style={[styles.iconTile, { backgroundColor: amberTile }]}>
              <Crown size={20} color={colors.amber} fill={colors.amber} />
            </View>
            <View style={styles.rowBody}>
              <View style={styles.premiumTitleRow}>
                <Text style={[styles.rowTitle, styles.premiumTitle, { color: colors.text }]}>Swipee Premium</Text>
                <View style={[styles.planBadge, { backgroundColor: userData.subscription?.isActive ? colors.primarySoft : colors.surface2 }]}>
                  <Text style={[styles.planBadgeText, { color: userData.subscription?.isActive ? colors.primaryText : colors.textSecondary }]}>
                    {planLabel}
                  </Text>
                </View>
              </View>
              {running ? (
                <TouchableOpacity
                  onPress={() => navigation.navigate('Subscription')}
                  accessibilityRole="button"
                  accessibilityHint="Opens your subscription"
                  style={styles.statusTap}
                >
                  <SubscriptionStatusPill sub={running} />
                </TouchableOpacity>
              ) : (
                <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                  Unlimited likes, rewind a pass, see who likes you.
                </Text>
              )}
            </View>
            {canUpgrade && (
              <TouchableOpacity
                style={[styles.plansButton, { backgroundColor: colors.text }]}
                onPress={() => setShowSubscription(true)}
                accessibilityRole="button"
                accessibilityLabel="See plans"
                hitSlop={{ top: 4, bottom: 4 }}
              >
                <Text style={[styles.plansButtonText, { color: colors.background }]}>See plans</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.table}>
            <View style={styles.tableHeader}>
              <Text style={[styles.tableColTitle, { color: colors.textSecondary }]}>What’s included</Text>
              <Text style={[styles.tablePlanTitle, { color: colors.text }]}>Plus</Text>
              <Text style={[styles.tablePlanTitle, { color: colors.text }]}>Premium</Text>
              <Text style={[styles.tablePlanTitle, { color: colors.text }]}>Ultimate</Text>
            </View>

            {benefits.map((item, idx) => (
              <View key={idx} style={[styles.tableRow, { borderTopColor: colors.border }]}>
                <Text style={[styles.rowLabel, { color: colors.text }]}>{item.label}</Text>
                <View style={styles.rowItem}>{renderBenefit(item.plus)}</View>
                <View style={styles.rowItem}>{renderBenefit(item.premium)}</View>
                <View style={styles.rowItem}>{renderBenefit(item.ultimate)}</View>
              </View>
            ))}
          </View>

          <TouchableOpacity
            style={[styles.seeAllBtn, { backgroundColor: colors.surface2, borderColor: colors.border }]}
            onPress={() => setShowSubscription(true)}
            accessibilityRole="button"
            accessibilityLabel="See all benefits"
          >
            <Text style={[styles.seeAllText, { color: colors.text }]}>See all benefits</Text>
          </TouchableOpacity>
        </View>

        {/* Boosts and crushes */}
        <View style={styles.stats}>
          <TouchableOpacity
            style={[styles.card, styles.statTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setShowBoost(true)}
            accessibilityRole="button"
            accessibilityLabel={`Boosts, ${boostCount} left. Boost your profile`}
          >
            <View style={[styles.iconTile, { backgroundColor: amberTile }]}>
              <Zap size={20} color={colors.amber} fill={colors.amber} />
            </View>
            <View>
              <Text style={[styles.statValue, { color: colors.text }]}>{boostCount}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Boosts</Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.card, styles.statTile, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => setShowCrush(true)}
            accessibilityRole="button"
            accessibilityLabel={`Crushes, ${crushCount} left. Get crushes`}
          >
            <View style={[styles.iconTile, { backgroundColor: blueTile }]}>
              <Star size={18} color={blueIcon} fill={blueIcon} />
            </View>
            <View>
              <Text style={[styles.statValue, { color: colors.text }]}>{crushCount}</Text>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Crushes</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* Verification, the double-date group and promo codes */}
        <View style={[styles.card, styles.list, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <TouchableOpacity
            style={styles.item}
            onPress={() => setShowVerify(true)}
            disabled={isVerified}
            accessibilityRole="button"
            accessibilityLabel={isVerified ? 'Profile verified' : 'Verify your profile'}
            accessibilityState={{ disabled: isVerified }}
          >
            <View style={[styles.iconTile, { backgroundColor: blueTile }]}>
              <ShieldCheck size={20} color={blueIcon} />
            </View>
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>
                {isVerified ? 'Profile verified' : 'Verify your profile'}
              </Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>
                {isVerified ? 'Your identity is confirmed' : 'Get the blue badge with a selfie'}
              </Text>
            </View>
            {isVerified
              ? <Check size={18} color={colors.success} />
              : <ChevronRight size={18} color={colors.textSecondary} />}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.item}
            onPress={() => navigation.navigate('GroupManagement')}
            accessibilityRole="button"
            accessibilityLabel="Double-date group"
          >
            <View style={[styles.iconTile, { backgroundColor: colors.primarySoft }]}>
              <Users size={20} color={colors.primaryText} />
            </View>
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Double-date group</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>Swipe together with a friend</Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.item}
            onPress={() => setShowRedeem(true)}
            accessibilityRole="button"
            accessibilityLabel="Redeem a code"
            accessibilityHint="Got a promo code? Use it here"
          >
            <View style={[styles.iconTile, { backgroundColor: colors.successSoft }]}>
              <Ticket size={20} color={colors.success} />
            </View>
            <View style={styles.rowBody}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>Redeem a code</Text>
              <Text style={[styles.rowSubtitle, { color: colors.textSecondary }]}>Got a promo code? Use it here</Text>
            </View>
            <ChevronRight size={18} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Modals */}
      <BoostModal isOpen={showBoost} onClose={() => setShowBoost(false)} />
      <CrushModal isOpen={showCrush} onClose={() => setShowCrush(false)} />
      <SubscriptionModal
        isVisible={showSubscription}
        onClose={() => setShowSubscription(false)}
      />
      <VerifyAccountModal isOpen={showVerify} onClose={() => setShowVerify(false)} />
      <RedeemCodeModal isOpen={showRedeem} onClose={() => setShowRedeem(false)} />
      <Modal visible={showPreview} animationType="slide" onRequestClose={() => setShowPreview(false)}>
        {showPreview && (
          <ExpandedProfileModal profile={ownProfile} onClose={() => setShowPreview(false)} showActions={false} />
        )}
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  statusTap: { marginTop: 6, alignSelf: 'flex-start' },
  screen: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 10,
    paddingTop: 8,
    gap: 10,
  },
  card: {
    borderRadius: radius.section,
    borderWidth: 1,
  },
  hero: {
    height: 330,
    borderRadius: radius.card,
    overflow: 'hidden',
  },
  shadeTop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    height: 140,
  },
  shadeBottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: '60%',
  },
  heroTop: {
    position: 'absolute',
    top: 12,
    left: 12,
    right: 12,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  heroBottom: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 16,
    gap: 12,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  heroName: {
    ...font('extrabold', 28, 34),
    letterSpacing: -0.5,
    color: glass.content,
    flexShrink: 1,
  },
  heroHint: {
    ...font('medium', 13, 18),
    color: glass.contentSecondary,
  },
  heroActions: {
    flexDirection: 'row',
    gap: 8,
  },
  heroButton: {
    flex: 1,
    height: 46,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  editButton: {
    shadowColor: '#DC2626',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
    elevation: 6,
  },
  previewButton: {
    backgroundColor: glass.background,
    borderWidth: 1,
    borderColor: glass.border,
  },
  heroButtonText: {
    ...font('extrabold', 15),
    color: glass.content,
  },
  premiumCard: {
    overflow: 'hidden',
    paddingVertical: 14,
    paddingLeft: 16,
    paddingRight: 14,
  },
  premiumHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  premiumTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  premiumTitle: {
    ...font('extrabold', 15, 20),
  },
  planBadge: {
    paddingHorizontal: 7,
    height: 18,
    borderRadius: radius.pill,
    justifyContent: 'center',
  },
  planBadgeText: {
    ...font('extrabold', 10),
    letterSpacing: 0.5,
  },
  plansButton: {
    height: 38,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plansButtonText: {
    ...font('extrabold', 13),
  },
  iconTile: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowBody: {
    flex: 1,
    gap: 1,
  },
  rowTitle: {
    ...font('bold', 15, 20),
  },
  rowSubtitle: {
    ...font('regular', 13, 18),
  },
  table: {
    marginTop: 18,
  },
  tableHeader: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  tableColTitle: {
    ...font('medium', 12),
    flex: 2,
  },
  tablePlanTitle: {
    ...font('bold', 11),
    flex: 1,
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 11,
    borderTopWidth: 1,
    alignItems: 'center',
  },
  rowLabel: {
    ...font('medium', 13),
    flex: 2,
  },
  rowItem: {
    flex: 1,
    alignItems: 'center',
  },
  rowText: {
    ...font('bold', 10),
  },
  seeAllBtn: {
    minHeight: 44,
    borderRadius: radius.pill,
    borderWidth: 1,
    marginTop: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seeAllText: {
    ...font('extrabold', 13),
  },
  stats: {
    flexDirection: 'row',
    gap: 10,
  },
  statTile: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 12,
  },
  statValue: {
    ...font('extrabold', 18, 22),
  },
  statLabel: {
    ...font('medium', 12, 16),
  },
  list: {
    padding: 6,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 10,
    borderRadius: 14,
    minHeight: 60,
  },
});
