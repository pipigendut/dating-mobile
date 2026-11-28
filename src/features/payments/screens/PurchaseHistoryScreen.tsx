import React, { useMemo, useState } from 'react';
import { ActivityIndicator, SectionList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Receipt } from 'lucide-react-native';

import { ScreenLayout } from '../../../shared/components/layout/ScreenLayout';
import { Button } from '../../../shared/components/ui/Button';
import { useTheme } from '../../../shared/hooks/useTheme';
import { font } from '../../../shared/theme/theme';
import { useOrders } from '../../../services/api/payments';
import { apiMessage } from '../../../services/api/event';
import { Order } from '../../../shared/types/payment';
import { SubscriptionModal } from '../../dashboard/components/SubscriptionModal';
import { byMonth, dayMonth, formatMoney, methodLabel, productTitle } from '../format';
import { leavePayment } from '../navigation';
import { PayTopBar, ProductIcon, StatusChip, paymentStyles } from '../components/PaymentParts';

/** Everything the user bought, on the web and in the stores, by month. Opened from Settings. */
export default function PurchaseHistoryScreen() {
  const navigation = useNavigation<any>();
  const { colors } = useTheme();
  const { orders, isLoading, error, refetch, isRefetching, fetchNextPage, hasNextPage, isFetchingNextPage } = useOrders();
  const sections = useMemo(() => byMonth(orders), [orders]);
  const [showPlans, setShowPlans] = useState(false);

  const open = (order: Order) => {
    if (order.status === 'pending' && order.checkout) navigation.navigate('Pay', { orderId: order.id });
    else navigation.navigate('PaymentResult', { orderId: order.id });
  };

  const content = () => {
    if (isLoading) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
    if (error) {
      return (
        <View style={styles.empty}>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>{apiMessage(error, "Couldn't load your purchases.")}</Text>
          <Button title="Try again" variant="secondary" onPress={() => refetch()} style={styles.emptyButton} />
        </View>
      );
    }
    if (orders.length === 0) {
      return (
        <View style={styles.empty}>
          <View style={[styles.emptyIcon, { backgroundColor: colors.surface2 }]}>
            <Receipt size={32} color={colors.textSecondary} strokeWidth={2} />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>No purchases yet</Text>
          <Text style={[styles.emptyText, { color: colors.textSecondary }]}>Plans, Boosts and Crushes you buy show up here.</Text>
          <Button title="See plans" variant="secondary" onPress={() => setShowPlans(true)} style={styles.emptyButton} />
        </View>
      );
    }
    return (
      <SectionList
        sections={sections}
        keyExtractor={(o) => o.id}
        contentContainerStyle={styles.list}
        stickySectionHeadersEnabled={false}
        onRefresh={refetch}
        refreshing={isRefetching && !isFetchingNextPage}
        onEndReached={() => hasNextPage && !isFetchingNextPage && fetchNextPage()}
        onEndReachedThreshold={0.4}
        renderSectionHeader={({ section }) => (
          <Text style={[paymentStyles.label, styles.month, { color: colors.textSecondary }]} accessibilityRole="header">
            {section.title}
          </Text>
        )}
        renderItem={({ item, index, section }) => (
          <OrderRow
            order={item}
            first={index === 0}
            last={index === section.data.length - 1}
            onPress={() => open(item)}
          />
        )}
        ListFooterComponent={
          isFetchingNextPage ? (
            <ActivityIndicator style={styles.more} color={colors.textSecondary} />
          ) : (
            <Text style={[paymentStyles.fine, styles.footNote, { color: colors.textSecondary }]}>
              Tap one to see its receipt. A pending one shows how to pay.
            </Text>
          )
        }
      />
    );
  };

  return (
    <ScreenLayout>
      <PayTopBar title="Purchase history" onBack={() => leavePayment(navigation)} />
      {content()}
      <SubscriptionModal isVisible={showPlans} onClose={() => setShowPlans(false)} />
    </ScreenLayout>
  );
}

function OrderRow({ order, first, last, onPress }: { order: Order; first: boolean; last: boolean; onPress: () => void }) {
  const { colors } = useTheme();
  const title = productTitle(order.product);
  const amount = formatMoney(order.amount, order.currency);
  const sub = `${dayMonth(order.created_at)} · ${methodLabel(order.method)}`;
  return (
    <TouchableOpacity
      style={[
        styles.item,
        { backgroundColor: colors.surface, borderColor: colors.border },
        first && styles.itemFirst,
        last && styles.itemLast,
        !first && { borderTopWidth: 1, borderTopColor: colors.border },
      ]}
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityLabel={`${title}, ${amount}, ${sub}, ${order.status}`}
    >
      <ProductIcon kind={order.product.kind} planName={order.product.plan_name} itemType={order.product.item_type} size={42} />
      <View style={styles.info}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>{title}</Text>
        <Text style={[paymentStyles.sub, { color: colors.textSecondary }]} numberOfLines={1}>{sub}</Text>
      </View>
      <View style={styles.right}>
        <Text style={[styles.amount, paymentStyles.money, { color: colors.text }]}>{amount}</Text>
        <StatusChip status={order.status} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  loading: { marginTop: 60 },
  list: { paddingHorizontal: 16, paddingTop: 8, paddingBottom: 32 },
  month: { marginHorizontal: 4, marginTop: 18, marginBottom: 8 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderLeftWidth: 1, borderRightWidth: 1 },
  itemFirst: { borderTopWidth: 1, borderTopLeftRadius: 20, borderTopRightRadius: 20 },
  itemLast: { borderBottomWidth: 1, borderBottomLeftRadius: 20, borderBottomRightRadius: 20 },
  info: { flex: 1, minWidth: 0, gap: 2 },
  title: { ...font('extrabold', 15, 20) },
  right: { alignItems: 'flex-end', gap: 5 },
  amount: { ...font('extrabold', 14) },
  more: { marginVertical: 16 },
  footNote: { marginTop: 14 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, paddingHorizontal: 36, paddingBottom: 80 },
  emptyIcon: { width: 72, height: 72, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { ...font('extrabold', 18, 24) },
  emptyText: { ...font('medium', 14, 20), textAlign: 'center' },
  emptyButton: { marginTop: 8, width: 'auto', paddingHorizontal: 28 },
});
