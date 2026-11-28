import { Alert, type AlertButton, type AlertOptions } from 'react-native';

export type { AlertButton, AlertOptions };

/** A dialog with a title, an optional message and buttons: the system's on the phones. */
export function showAlert(title: string, message?: string, buttons?: AlertButton[], options?: AlertOptions): void {
  Alert.alert(title, message, buttons, options);
}
