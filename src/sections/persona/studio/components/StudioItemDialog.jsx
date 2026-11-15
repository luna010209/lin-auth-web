import Dialog from '@mui/material/Dialog';
import DialogActions from '@mui/material/DialogActions';
import DialogContent from '@mui/material/DialogContent';
import DialogTitle from '@mui/material/DialogTitle';
import Button from '@mui/material/Button';
import Stack from '@mui/material/Stack';

export function StudioItemDialog({ open, title, onClose, onSubmit, saving, children, saveLabel, cancelLabel }) {
  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>{title}</DialogTitle>
      <DialogContent>
        <Stack spacing={2} sx={{ pt: 1 }}>
          {children}
        </Stack>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose} disabled={saving}>
          {cancelLabel}
        </Button>
        <Button variant="contained" onClick={onSubmit} disabled={saving}>
          {saving ? '…' : saveLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}