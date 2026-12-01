/** "Download my data": confirms, downloads the export and saves it as one JSON file. */
import { useState } from 'react';
import { useToastStore } from '../../../store/useToastStore';
import { showAlert } from '../../../shared/alert/showAlert';
import { dataExportErrorMessage, dataExportFileName, dataExportService } from '../../../services/api/dataExport';
import { deliverJsonFile, savesToDownloads } from '../../../services/jsonFile';

export function useDataExport() {
  const [isExporting, setIsExporting] = useState(false);
  const { showToast } = useToastStore();

  // Download my data: one file with everything Swipee holds about the user.
  const handleDownloadData = () => {
    showAlert('Download my data', "We'll put everything Swipee holds about you in one file.", [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Download', onPress: downloadData },
    ]);
  };

  const downloadData = async () => {
    setIsExporting(true);
    try {
      let json: string;
      try {
        json = await dataExportService.download();
      } catch (e) {
        showToast(dataExportErrorMessage(e), 'error');
        return;
      }
      const name = dataExportFileName(new Date());
      try {
        await deliverJsonFile(name, json);
      } catch (e) {
        console.error('Saving the data export failed:', e);
        showToast('Could not save the file. Try again.', 'error');
        return;
      }
      if (savesToDownloads) showToast(`Saved ${name}`, 'success');
    } finally {
      setIsExporting(false);
    }
  };

  return { isExporting, handleDownloadData };
}
