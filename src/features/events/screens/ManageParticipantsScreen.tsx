import React from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';
import { UserMinus } from 'lucide-react-native';

import { showAlert } from '../../../shared/alert/showAlert';
import { eventInsideApi, useEventMutation, useEventParticipants } from '../../../services/api/event';
import { fail, kit, ManageCard, ManagePage } from '../components/ManageKit';
import PersonAvatar from '../components/PersonAvatar';
import { useEventContext } from '../EventThemeContext';

/** Everyone taking part, for organizers, with a way to take someone out. */
export default function ManageParticipantsScreen() {
  const { event, theme } = useEventContext();
  const participants = useEventParticipants(event.id);
  const removeP = useEventMutation(event.id, (entityId: string) => eventInsideApi.removeParticipant(event.id, entityId));

  return (
    <ManagePage title={`Participants (${participants.total || event.participant_count})`}>
      {participants.isLoading ? (
        <ActivityIndicator color={theme.text} style={{ marginTop: 24 }} />
      ) : !participants.items.length ? (
        <ManageCard label="Participants">
          <Text style={[kit.hint, { color: theme.textSecondary }]}>Nobody has joined yet.</Text>
        </ManageCard>
      ) : (
        <ManageCard label={`${participants.total} taking part`} list>
          <View>
            {participants.items.map((p, index) => (
              <View key={p.entity_id} style={[kit.row, index > 0 && { borderTopWidth: 1, borderTopColor: theme.border }]}>
                <PersonAvatar name={p.name} uri={p.photo_url} size={40} />
                <Text style={[kit.who, { color: theme.text }]} numberOfLines={1}>
                  {p.age ? `${p.name}, ${p.age}` : p.name}
                </Text>
                <TouchableOpacity
                  onPress={() =>
                    showAlert(`Remove ${p.name}?`, 'They leave the event and their likes no longer count. You can invite them again.', [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Remove', style: 'destructive', onPress: () => removeP.mutate(p.entity_id, { onError: fail('Could not remove') }) },
                    ])
                  }
                  style={kit.x}
                  accessibilityRole="button"
                  accessibilityLabel={`Remove ${p.name}`}
                >
                  <UserMinus size={18} color={theme.textSecondary} strokeWidth={2.2} />
                </TouchableOpacity>
              </View>
            ))}
          </View>
          {participants.hasNextPage && (
            <TouchableOpacity
              style={[kit.more, { backgroundColor: theme.background }]}
              onPress={() => participants.fetchNextPage()}
              disabled={participants.isFetchingNextPage}
              accessibilityRole="button"
            >
              {participants.isFetchingNextPage ? (
                <ActivityIndicator color={theme.text} />
              ) : (
                <Text style={[kit.moreText, { color: theme.text }]}>Show more ({participants.total - participants.items.length} more)</Text>
              )}
            </TouchableOpacity>
          )}
        </ManageCard>
      )}
    </ManagePage>
  );
}
