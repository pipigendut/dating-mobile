import apiClient from '../../lib/api';

/** How many times a day the server lets a user download their data. */
export const DATA_EXPORTS_PER_DAY = 3;

/** Reading the whole account takes longer than an ordinary request. */
const EXPORT_TIMEOUT_MS = 60_000;

export const dataExportService = {
  /**
   * Everything Swipee holds about the signed-in user (GET /users/me/export),
   * as the JSON text of the file to save.
   */
  download: async (): Promise<string> => {
    const response = await apiClient.get('/users/me/export', { timeout: EXPORT_TIMEOUT_MS });
    return JSON.stringify(response.data, null, 2);
  },
};

/** The file's name for the day it is saved: swipee-data-YYYY-MM-DD.json. */
export function dataExportFileName(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `swipee-data-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

/** The toast for a download that failed. */
export function dataExportErrorMessage(err: any): string {
  const status: number | undefined = err?.response?.status;
  if (status === undefined) return "Couldn't reach Swipee. Check your connection and try again.";
  if (status === 429) return `You can download your data ${DATA_EXPORTS_PER_DAY} times a day`;
  return err.response.data?.message || 'Could not download your data. Try again.';
}
