import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';

/** The phones have no Downloads folder for apps: the share sheet saves or sends the file. */
export const savesToDownloads = false;

/** Writes the file to the cache and opens the share sheet with it. */
export async function deliverJsonFile(name: string, json: string): Promise<void> {
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(json);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json', dialogTitle: name });
}
