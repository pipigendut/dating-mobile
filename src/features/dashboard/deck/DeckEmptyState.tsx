/** What the deck shows with no cards: a spinner while loading, else the empty message with refresh (and rewind). */
import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { RotateCcw, Lock } from 'lucide-react-native';
import { useTheme } from '../../../shared/hooks/useTheme';
import { darkColors } from '../../../shared/theme/theme';
import { styles } from './DeckEmptyState.styles';

interface DeckEmptyStateProps {
  /** Cards may still come: show the spinner. */
  loading: boolean;
  error: boolean;
  emptyMessage: string;
  emptySubtitle: string;
  lastWasPass: boolean;
  rewinding: boolean;
  canRewind: boolean;
  onRewind: () => void;
  onRefresh: () => void;
}

export function DeckEmptyState({
  loading,
  error,
  emptyMessage,
  emptySubtitle,
  lastWasPass,
  rewinding,
  canRewind,
  onRewind,
  onRefresh,
}: DeckEmptyStateProps) {
  const { colors } = useTheme();

  if (loading) {
    return (
      <View style={styles.emptyContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={[styles.emptyTitle, { color: colors.text }]}>Finding perfect matches...</Text>
      </View>
    );
  }

  return (
    <View style={styles.emptyContainer}>
      <Text style={[styles.emptyTitle, { color: colors.text }]}>
        {error ? 'Could not load profiles' : emptyMessage}
      </Text>
      <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
        {error ? 'Check your connection and try again.' : emptySubtitle}
      </Text>
      {/* The last card was passed: the buttons under the cards are gone
          with it, so its rewind is offered here. */}
      {lastWasPass && (
        <TouchableOpacity
          style={[styles.emptyRewind, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={onRewind}
          disabled={rewinding}
          accessibilityRole="button"
          accessibilityLabel={canRewind ? 'Rewind last pass' : 'Rewind last pass (Premium)'}
          accessibilityState={{ busy: rewinding }}
        >
          {rewinding ? (
            <ActivityIndicator size="small" color={colors.text} />
          ) : (
            <>
              {canRewind ? (
                <RotateCcw size={18} color={darkColors.amber} strokeWidth={2.6} />
              ) : (
                <Lock size={16} color={colors.textSecondary} strokeWidth={2.6} />
              )}
              <Text style={[styles.emptyRewindText, { color: colors.text }]}>Rewind last pass</Text>
            </>
          )}
        </TouchableOpacity>
      )}
      <TouchableOpacity
        style={[styles.refreshButton, { backgroundColor: colors.primary }, lastWasPass && styles.refreshAfterRewind]}
        onPress={onRefresh}
        accessibilityRole="button"
      >
        <Text style={styles.refreshButtonText}>Refresh</Text>
      </TouchableOpacity>
    </View>
  );
}
