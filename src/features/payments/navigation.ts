/** Back from a buying page; one opened by a link (nothing behind it) goes home. */
export function leavePayment(navigation: { canGoBack: () => boolean; goBack: () => void; navigate: (name: string) => void }) {
  if (navigation.canGoBack()) navigation.goBack();
  else navigation.navigate('Main');
}
