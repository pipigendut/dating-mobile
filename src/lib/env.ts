/**
 * A value from .env. The build must set it: a missing one stops the app at
 * start with its name, rather than talking to the wrong server. (Expo inlines
 * process.env.EXPO_PUBLIC_* only when written out in full, so each caller
 * reads its value by name.)
 */
export function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`${name} is not set: add it to .env (see .env.example)`);
  return value;
}
