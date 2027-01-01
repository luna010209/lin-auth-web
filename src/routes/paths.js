export const paths = {
  notAllowed: '/not-allowed',
  notFound: '/not-found',

  auth: {
    signUp: '/sign-up',
    login: '/login',

    app: {
      check: '/app',
      register: '/app/register',
      confirm: '/app/confirm',
    },

    changePassword: '/change-password',
  },

  main: {
    home: '/home',
    /** Home with one post open in a pop-up. */
    post: (postId) => `/home?postId=${postId}`,
    createPost: '/post/create',
    createStory: '/story/create',
    createReel: '/reel/create',
  },

  persona: {
    manage: '/persona',
    /** Route pattern for permissions + router (`/persona/:personaId/studio`). */
    studioRoute: '/persona/:personaId/studio',
    studio: (personaId, section = 'overview') => {
      const base = `/persona/${personaId}/studio`;
      return section && section !== 'overview' ? `${base}?section=${section}` : base;
    },
    profileRoute: '/persona/:personaId/profile',
    profile: (personaId) => `/persona/${personaId}/profile`,
  },

  profile: {
    root: '/profile',
  },

  ai: {
    root: '/ai',
    /** Route pattern for permissions + router. */
    chatRoute: '/ai/:conversationId?',
    chat: (conversationId) => (conversationId == null ? '/ai' : `/ai/${conversationId}`),
  },

  admin: {
    dashboard: '/admin/dashboard',
  },
};
