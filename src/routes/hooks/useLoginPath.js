import { useLocation } from 'react-router';

import { paths } from '../paths';

// ----------------------------------------------------------------------

/** Link to the login page that comes back to the open page, with its query (`?postId=`). */
export function useLoginPath() {
  const { pathname, search } = useLocation();
  return `${paths.auth.login}?${new URLSearchParams({ returnTo: pathname + search })}`;
}
