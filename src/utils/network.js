/** The two feeds. */
export const NETWORKS = ['SOCIAL', 'PROFESSIONAL'];

/** What a persona can be, and where a post can go. */
export const NETWORK_CHOICES = [...NETWORKS, 'BOTH'];

/** The feeds of a persona or a post. Without a type it counts as both. */
export const feedsOf = (network) => (NETWORKS.includes(network) ? [network] : NETWORKS);

/** Where a persona of this type can post. */
export const postChoicesOf = (personaNetwork) =>
  NETWORKS.includes(personaNetwork) ? [personaNetwork] : NETWORK_CHOICES;
