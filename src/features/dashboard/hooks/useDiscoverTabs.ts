/** Discover's People / Double dates tabs: the active one, the switch (which may need a group), and the sliding pill. */
import { useEffect, useRef, useState } from 'react';
import { Animated } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { userService } from '../../../services/api/user';
import { useGroupStore } from '../../../store/useGroupStore';

export type DiscoverTab = 'user' | 'group';

export function useDiscoverTabs(setIsDetailMode: (mode: boolean) => void) {
  const { group, setGroup } = useGroupStore();
  const [activeTab, setActiveTab] = useState<DiscoverTab>('user');
  const navigation = useNavigation<any>();

  // The white pill under the active tab slides between the two.
  const indicatorAnim = useRef(new Animated.Value(0)).current;
  const [trackWidth, setTrackWidth] = useState(0);

  // The pill follows the active tab. The header (with the tabs) is part of
  // each deck, so switching tabs mounts a new one: the pill is moved by the
  // JS driver, which every mounted copy follows (a native-driven move only
  // reaches the view it started on).
  useEffect(() => {
    Animated.spring(indicatorAnim, {
      toValue: activeTab === 'group' ? 1 : 0,
      useNativeDriver: false,
      tension: 80,
      friction: 12,
    }).start();
  }, [activeTab, indicatorAnim]);

  const [checkingGroup, setCheckingGroup] = useState(false);

  // Double dates need a group: switch once it is known, or go and make one
  // (the tab does not flip over and back).
  const handleTabPress = async (tab: DiscoverTab) => {
    if (tab === activeTab || checkingGroup) return;
    setIsDetailMode(false); // Reset detail mode when switching tabs
    if (tab === 'user' || group) {
      setActiveTab(tab);
      return;
    }
    setCheckingGroup(true);
    try {
      const fetchedGroup = await userService.getMyGroup();
      if (fetchedGroup?.id) {
        setGroup(fetchedGroup);
        setActiveTab('group');
        return;
      }
    } catch (e: any) {
      console.error('[HomeScreen] Failed to fetch group:', e);
    } finally {
      setCheckingGroup(false);
    }
    navigation.navigate('GroupManagement');
  };

  return { activeTab, group, indicatorAnim, trackWidth, setTrackWidth, handleTabPress };
}
