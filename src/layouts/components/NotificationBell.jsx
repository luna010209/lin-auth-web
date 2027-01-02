import { useState, useEffect, useCallback } from 'react';

import Badge from '@mui/material/Badge';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Button from '@mui/material/Button';
import Divider from '@mui/material/Divider';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItemAvatar from '@mui/material/ListItemAvatar';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemText from '@mui/material/ListItemText';
import Popover from '@mui/material/Popover';
import Typography from '@mui/material/Typography';

import { Iconify } from '../../components/iconify';
import { useActivePersona } from '../../sections/persona/context/ActivePersonaContext';
import {
  fetchNotifications,
  fetchUnreadCount,
  markNotificationRead,
  markAllNotificationsRead,
} from '../../api/services/notificationService';
import { fToNow } from '../../utils/formatTime';
import { useRouter } from '../../routes/hooks';

function notificationMessage(n) {
  switch (n.type) {
    case 'FOLLOW':
      return { text: 'started following you', icon: 'solar:user-plus-bold' };
    case 'POST_LIKE':
      return { text: 'liked your post', icon: 'solar:heart-bold' };
    case 'POST_COMMENT':
      return { text: 'commented on your post', icon: 'solar:chat-round-dots-bold' };
    default:
      return { text: 'sent you a notification', icon: 'solar:bell-bold' };
  }
}

export function NotificationBell() {
  const { activePersona } = useActivePersona();
  const router = useRouter();
  const [anchorEl, setAnchorEl] = useState(null);
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const personaId = activePersona?.id;

  const loadUnreadCount = useCallback(async () => {
    if (!personaId) return;
    try {
      const count = await fetchUnreadCount(personaId);
      setUnreadCount(count);
    } catch { /* ignore */ }
  }, [personaId]);

  useEffect(() => {
    loadUnreadCount();
    const interval = setInterval(loadUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [loadUnreadCount]);

  const handleOpen = async (event) => {
    setAnchorEl(event.currentTarget);
    if (!personaId) return;
    try {
      const data = await fetchNotifications(personaId, 20);
      setNotifications(data ?? []);
    } catch { /* ignore */ }
  };

  const handleClose = () => setAnchorEl(null);

  const handleMarkAllRead = async () => {
    if (!personaId) return;
    try {
      await markAllNotificationsRead(personaId);
      setUnreadCount(0);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch { /* ignore */ }
  };

  const handleClickNotification = async (n) => {
    if (!n.read && personaId) {
      try {
        await markNotificationRead(personaId, n.id);
        setUnreadCount((prev) => Math.max(0, prev - 1));
        setNotifications((prev) => prev.map((item) => (item.id === n.id ? { ...item, read: true } : item)));
      } catch { /* ignore */ }
    }
    handleClose();
    if (n.type === 'FOLLOW') {
      router.push(`/persona/${n.actorId}/profile`);
    } else if (n.type === 'POST_LIKE' && n.referenceId) {
      router.push('/');
    }
  };

  if (!personaId) return null;

  const open = Boolean(anchorEl);

  return (
    <>
      <IconButton color={open ? 'primary' : 'default'} onClick={handleOpen}>
        <Badge badgeContent={unreadCount} color="error" max={99}>
          <Iconify icon="solar:bell-bing-bold-duotone" width={24} />
        </Badge>
      </IconButton>

      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ paper: { sx: { width: 360, maxHeight: 480 } } }}
      >
        <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', px: 2, py: 1.5 }}>
          <Typography variant="h6">Notifications</Typography>
          {unreadCount > 0 && (
            <Button size="small" onClick={handleMarkAllRead}>
              Mark all read
            </Button>
          )}
        </Box>

        <Divider />

        {notifications.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Iconify icon="solar:bell-off-bold-duotone" width={48} sx={{ color: 'text.disabled', mb: 1 }} />
            <Typography variant="body2" color="text.secondary">
              No notifications yet
            </Typography>
          </Box>
        ) : (
          <List disablePadding sx={{ overflow: 'auto' }}>
            {notifications.map((n) => {
              const { text, icon } = notificationMessage(n);
              return (
                <ListItemButton
                  key={n.id}
                  onClick={() => handleClickNotification(n)}
                  sx={{
                    py: 1.5,
                    px: 2,
                    ...(!n.read && { bgcolor: 'action.hover' }),
                  }}
                >
                  <ListItemAvatar>
                    <Avatar src={n.actorAvatarUrl} sx={{ width: 40, height: 40 }}>
                      {n.actorName?.[0]}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Typography variant="body2" component="span">
                        <Typography variant="subtitle2" component="span">
                          {n.actorName}
                        </Typography>
                        {' '}
                        {text}
                      </Typography>
                    }
                    secondary={
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mt: 0.25 }}>
                        <Iconify icon={icon} width={14} sx={{ color: 'text.disabled' }} />
                        <Typography variant="caption" color="text.disabled">
                          {fToNow(n.createdAt)} ago
                        </Typography>
                      </Box>
                    }
                  />
                  {!n.read && (
                    <Box
                      sx={{
                        width: 8,
                        height: 8,
                        borderRadius: '50%',
                        bgcolor: 'primary.main',
                        flexShrink: 0,
                        ml: 1,
                      }}
                    />
                  )}
                </ListItemButton>
              );
            })}
          </List>
        )}
      </Popover>
    </>
  );
}
