import Button from '@mui/material/Button';
import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';

import { useTranslate } from '../../locales';
import { RouterLink } from '../../routes/components/RouterLink';
import { useLoginPath } from '../../routes/hooks/useLoginPath';
import { paths } from '../../routes/paths';

// ----------------------------------------------------------------------

/** Shown when a guest wants to react, save or comment. */
export function LoginDialog({ open, onClose }) {
  const { t } = useTranslate('feed');
  const loginPath = useLoginPath();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xs"
      aria-labelledby="login-dialog-title"
    >
      <DialogTitle id="login-dialog-title">{t('guest.promptTitle')}</DialogTitle>
      <DialogContent sx={{ color: 'text.secondary' }}>{t('guest.promptText')}</DialogContent>
      <DialogActions>
        <Button component={RouterLink} href={paths.auth.signUp} color="inherit">
          {t('guest.signUp')}
        </Button>
        <Button component={RouterLink} href={loginPath} variant="contained" color="inherit">
          {t('guest.login')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}
