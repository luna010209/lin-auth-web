import { lazy } from 'react';
import { AuthGuard } from '../../auth/guard';
import { PersonaOnboardingGuard } from '../../auth/guard/PersonaOnboardingGuard';
import { ProfileCompletionGuard } from '../../auth/guard/ProfileCompletionGuard';
import { createPermissionLoader } from '../permissions';
import { GuestHome } from './layout/GuestHome';
import PrivateLayout from './layout/PrivateLayout';
import { paths } from '../paths';

// ----------------------------------------------------------------------

const HomePage = lazy(() => import('src/pages/home/Home'));
const PersonaManagePage = lazy(() => import('src/pages/persona/Manage'));
const PersonaStudioPage = lazy(() => import('src/pages/persona/Studio'));
const ProfilePage = lazy(() => import('src/pages/profile/Profile'));
const AssistantPage = lazy(() => import('src/pages/ai/Assistant'));
const CreatePostPage = lazy(() => import('src/pages/post/CreatePost'));
const CreateStoryPage = lazy(() => import('src/pages/post/CreateStory'));
const CreateReelPage = lazy(() => import('src/pages/post/CreateReel'));
const PersonaProfilePage = lazy(() => import('src/pages/persona/PersonaProfile'));
const AdminDashboardPage = lazy(() => import('src/pages/admin/Dashboard'));

/** Private paths: auth required, except home, which guests can read */
export const privateRoutes = [
  {
    element: (
      <GuestHome>
        <AuthGuard>
          <ProfileCompletionGuard>
            <PersonaOnboardingGuard>
              <PrivateLayout />
            </PersonaOnboardingGuard>
          </ProfileCompletionGuard>
        </AuthGuard>
      </GuestHome>
    ),
    loader: createPermissionLoader,
    children: [
      { path: paths.main.home, element: <HomePage /> },
      { path: paths.main.createPost, element: <CreatePostPage /> },
      { path: paths.main.createStory, element: <CreateStoryPage /> },
      { path: paths.main.createReel, element: <CreateReelPage /> },
      { path: paths.profile.root, element: <ProfilePage /> },
      { path: paths.persona.manage, element: <PersonaManagePage /> },
      { path: paths.persona.studioRoute, element: <PersonaStudioPage /> },
      { path: paths.persona.profileRoute, element: <PersonaProfilePage /> },
      { path: paths.ai.chatRoute, element: <AssistantPage /> },
      { path: paths.admin.dashboard, element: <AdminDashboardPage /> },
    ],
  },
];
