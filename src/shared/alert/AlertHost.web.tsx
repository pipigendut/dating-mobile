import React, { useEffect } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '../hooks/useTheme';
import { font, radius } from '../theme/theme';
import { useAlertQueue, type AlertButton } from './showAlert.web';

/** Shows the app's alerts on the web, one at a time. Mount once. */
export default function AlertHost() {
  const { colors } = useTheme();
  const alert = useAlertQueue((s) => s.queue[0]);
  const shift = useAlertQueue((s) => s.shift);

  const press = (button?: AlertButton) => {
    shift();
    button?.onPress?.();
  };
  const dismiss = () => {
    if (!alert?.cancelable) return;
    const cancel = alert.buttons.find((b) => b.style === 'cancel');
    shift();
    if (cancel) cancel.onPress?.();
    else alert.onDismiss?.();
  };

  useEffect(() => {
    if (!alert) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismiss();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // dismiss reads the current alert
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [alert]);

  if (!alert) return null;
  // Side by side for two, stacked for more: the phones' layout.
  const row = alert.buttons.length <= 2;

  return (
    <Modal visible transparent animationType="fade" onRequestClose={dismiss}>
      <Pressable style={[styles.scrim, { backgroundColor: colors.scrim }]} onPress={dismiss} accessible={false}>
        <Pressable
          style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}
          onPress={() => {}}
          accessibilityRole="alert"
          aria-modal
          aria-labelledby={`alert-${alert.id}-title`}
        >
          <Text nativeID={`alert-${alert.id}-title`} style={[styles.title, { color: colors.text }]}>
            {alert.title}
          </Text>
          {!!alert.message && <Text style={[styles.message, { color: colors.textSecondary }]}>{alert.message}</Text>}
          <View style={[styles.buttons, row ? styles.row : styles.column]}>
            {alert.buttons.map((button, i) => {
              const destructive = button.style === 'destructive';
              const cancel = button.style === 'cancel';
              const main = !cancel && i === alert.buttons.length - 1;
              return (
                <Pressable
                  key={`${button.text}-${i}`}
                  onPress={() => press(button)}
                  accessibilityRole="button"
                  // react-native-web adds `hovered` to the state.
                  style={(state) => [
                    styles.button,
                    row && styles.grow,
                    { backgroundColor: destructive ? colors.error : main ? colors.primary : colors.surface2 },
                    (state as { hovered?: boolean }).hovered && styles.hovered,
                  ]}
                >
                  <Text style={[styles.buttonText, { color: destructive || main ? colors.white : colors.text }]}>
                    {button.text ?? 'OK'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  card: { width: '100%', maxWidth: 360, borderRadius: radius.section, borderWidth: 1, padding: 22, gap: 8 },
  title: { ...font('extrabold', 18, 24) },
  message: { ...font('medium', 15, 21) },
  buttons: { marginTop: 12, gap: 10 },
  row: { flexDirection: 'row' },
  column: { flexDirection: 'column' },
  grow: { flex: 1 },
  button: { minHeight: 46, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 14 },
  hovered: { opacity: 0.88 },
  buttonText: { ...font('bold', 15) },
});
