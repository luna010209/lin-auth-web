import { Navigate } from 'react-router-dom';
import { paths } from '../paths';

/** Public entry: send everyone to the feed. */
export const publicRoutes = [
  {
    path: '/',
    element: <Navigate to={paths.main.home} replace />,
  },
];
