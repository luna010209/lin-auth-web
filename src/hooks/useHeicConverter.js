import { useCallback, useState } from 'react';
import { enqueueSnackbar } from 'notistack';

import { useTranslate } from '../locales';
import { isHeic, toJpeg } from '../utils/photoFile';

// ----------------------------------------------------------------------

/**
 * `convert(files)` returns the same files with HEIC photos turned into JPEG.
 * A photo that cannot be read is left out, and the user gets a message.
 */
export function useHeicConverter() {
  const { t } = useTranslate('persona');
  const [converting, setConverting] = useState(false);

  const convert = useCallback(
    async (files) => {
      if (!files.some(isHeic)) return files;

      setConverting(true);
      const ready = [];
      // One at a time, because a decoded photo needs a lot of memory
      for (const file of files) {
        try {
          ready.push(isHeic(file) ? await toJpeg(file) : file);
        } catch {
          enqueueSnackbar(t('message.photoReadFail', { name: file.name }), { variant: 'error' });
        }
      }
      setConverting(false);
      return ready;
    },
    [t]
  );

  return { convert, converting };
}
