import React, { useState } from 'react';
import { View, Text, ScrollView, TouchableOpacity, Modal, StatusBar } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Zap, Star } from 'lucide-react-native';
import { useUserStore } from '../../../store/useUserStore';
import { useTheme } from '../../../shared/hooks/useTheme';
import { useTabBarSpace } from '../../../app/navigation/FloatingTabBar';
import { useOwnProfile } from '../hooks/useOwnProfile';
import { ProfileHero } from '../components/profile/ProfileHero';
import { PremiumCard } from '../components/profile/PremiumCard';
import { ProfileActionsList } from '../components/profile/ProfileActionsList';
import { styles } from './ProfileScreen.styles';

// Modals
import BoostModal from '../components/BoostModal';
import CrushModal from '../components/CrushModal';
import { SubscriptionModal } from '../../dashboard/components/SubscriptionModal';
import VerifyAccountModal from '../components/VerifyAccountModal';
import RedeemCodeModal from '../components/RedeemCodeModal';
import ExpandedProfileModal from '../../dashboard/components/ExpandedProfileModal';

export default function ProfileScreen() {
  const { colors, isDark } = useTheme();
  const tabBarSpace = useTabBarSpace();
  const { userData } = useUserStore();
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

  const amberTile = colors.amberSoft;
  const blueTile = colors.crushSoft;
  const blueIcon = colors.crushText;

  const ownProfile = useOwnProfile(userData);

  return (
    <SafeAreaView edges={['top']} style={[styles.screen, { backgroundColor: colors.background }]}>
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} backgroundColor={colors.background} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: tabBarSpace }]}
        showsVerticalScrollIndicator={false}
      >
        {/* The user's own card, as others see it */}
        <ProfileHero
          userData={userData}
          mainPhoto={mainPhoto}
          isVerified={isVerified}
          onPreview={() => setShowPreview(true)}
        />

        {/* Premium */}
        <PremiumCard userData={userData} onShowPlans={() => setShowSubscription(true)} />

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
        <ProfileActionsList
          isVerified={isVerified}
          onVerify={() => setShowVerify(true)}
          onRedeem={() => setShowRedeem(true)}
        />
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
