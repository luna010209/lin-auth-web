import { getApiErrorMessage } from '../../api/axios';
import {
  createPersonaPostWithMedia,
  deletePersonaPost,
  getPersonaPost,
  listPersonaFeed,
  listPersonaPosts,
  personaHobbyApi,
  personaLanguageApi,
  personaSkillApi,
  updatePersonaPost,
} from '../../api/services/personaResources';
import {
  activatePersona,
  createPersona,
  deletePersona,
  fetchInactivePersonas,
  fetchPersona,
  fetchPersonas,
  updatePersona,
  updatePersonaAvatar,
} from '../../api/services/personaService';
import { paths } from '../../routes/paths';
import { NETWORK_CHOICES, feedsOf, postChoicesOf } from '../../utils/network';
import { LANGUAGE_OPTIONS, PERSONA_STUDIO_SECTIONS } from '../persona/studio/personaStudioConfig';

// ----------------------------------------------------------------------
// What the assistant can do. lin-ai chooses an action, and this app calls lin-auth.

const LANGUAGE_CODES = LANGUAGE_OPTIONS.join(', ');

const STUDIO_SECTIONS = PERSONA_STUDIO_SECTIONS.map((section) => section.id);

export const OPEN_PAGE = 'OPEN_PAGE';

const PERSONA_ID = { description: 'Id of the persona', required: true };
const POST_ID = { description: 'Id of the post', required: true };

export const SERVICE = 'Personal profiles (personas) and posts for followers (SOCIAL) or work connections (PROFESSIONAL)';

export const ACTIONS = [
  {
    name: 'FIND_POSTS_FOR_ME',
    description:
      'Finds recommended posts for the current persona. It cannot search by topic.',
    confirm: false,
    fields: {
      network: {
        description:
          'SOCIAL finds posts from people the persona follows, PROFESSIONAL finds posts about work from its connections. Only use what the current persona can use. Leave out for its first feed',
        options: ['SOCIAL', 'PROFESSIONAL'],
      },
    },
  },
  {
    name: 'FIND_MY_POSTS',
    description:
      "Finds the current persona's own posts, newest first. When descriptionCut is true, the text is not complete: search again with the title before you change that text.",
    confirm: false,
    fields: {
      keyword: {
        description: 'One word or short phrase to search for. Leave out for the newest posts',
      },
    },
  },
  {
    name: 'CREATE_POST',
    description: 'Creates a post for the current persona. The user adds photos in the form.',
    fields: {
      network: {
        description:
          'Where the post appears. SOCIAL is a short, personal post for followers, PROFESSIONAL is a post about work for connections, BOTH shows one post in both feeds. Only use what the current persona can use. Leave out when the user did not make it clear; the user chooses in the form',
        required: true,
        options: NETWORK_CHOICES,
      },
      title: { description: 'Title, up to 255 characters', required: true },
      description: { description: 'Text of the post', required: true },
    },
  },
  {
    name: 'UPDATE_POST',
    description:
      "Changes the title or text of the current persona's own post. It cannot change photos or videos.",
    fields: {
      postId: POST_ID,
      title: {
        description:
          'The complete title, up to 255 characters. Send the current title when it does not change',
        required: true,
      },
      description: { description: 'The complete new text. Leave out when it does not change' },
    },
  },
  {
    name: 'DELETE_POST',
    description: "Permanently deletes the current persona's own post, with its photos and comments",
    fields: { postId: POST_ID },
  },
  {
    name: 'FIND_PERSONAS',
    description: 'Finds the personas of the user',
    confirm: false,
    fields: {
      active: {
        description: 'false finds deactivated personas. Leave out for the active ones',
        options: ['true', 'false'],
      },
    },
  },
  {
    name: 'CREATE_PERSONA',
    description:
      'Creates a new persona for the user. The user adds a photo in the form. Skills, hobbies and languages can be added after the persona is created.',
    fields: {
      displayName: { description: 'Name to show, up to 150 characters', required: true },
      headline: { description: 'One line about the person, up to 255 characters' },
      bio: { description: 'Longer text about the person, up to 5000 characters' },
      network: {
        description:
          'Type of the persona. SOCIAL is for personal posts and followers, PROFESSIONAL is for work posts and connections, BOTH is for the two together. Leave out for SOCIAL',
        options: NETWORK_CHOICES,
      },
    },
  },
  {
    name: 'UPDATE_PERSONA',
    description: 'Changes the name, headline, bio or type of a persona',
    fields: {
      personaId: PERSONA_ID,
      displayName: {
        description: 'New name, up to 150 characters. Leave out when it does not change',
      },
      headline: {
        description: 'New headline, up to 255 characters. Leave out when it does not change',
      },
      bio: {
        description:
          'The complete new bio, up to 5000 characters. Leave out when it does not change',
      },
      network: {
        description:
          'New type. Posts of a type that is turned off are hidden, not deleted. Leave out when it does not change',
        options: NETWORK_CHOICES,
      },
    },
  },
  {
    name: 'DEACTIVATE_PERSONA',
    description:
      'Deactivates a persona, also when the user asks to delete it. It is hidden and can be restored. The last active persona cannot be deactivated.',
    fields: { personaId: PERSONA_ID },
  },
  {
    name: 'ACTIVATE_PERSONA',
    description: 'Restores a deactivated persona with all its data',
    fields: { personaId: PERSONA_ID },
  },
  {
    name: 'FIND_PERSONA_DETAILS',
    description: 'Finds the skills, hobbies and languages of a persona, with their ids',
    confirm: false,
    fields: { personaId: PERSONA_ID },
  },
  {
    name: 'ADD_PERSONA_DETAILS',
    description: 'Adds skills, hobbies or languages to a persona',
    fields: {
      personaId: PERSONA_ID,
      skills: { description: 'New skills, separated by commas' },
      hobbies: { description: 'New hobbies, separated by commas' },
      languages: {
        description: `New language codes separated by commas. Only: ${LANGUAGE_CODES}`,
      },
    },
  },
  {
    name: 'REMOVE_PERSONA_DETAIL',
    description: 'Removes one skill, hobby or language from a persona',
    fields: {
      personaId: PERSONA_ID,
      type: {
        description: 'What to remove',
        required: true,
        options: ['SKILL', 'HOBBY', 'LANGUAGE'],
      },
      detailId: { description: 'Id of the skill, hobby or language', required: true },
    },
  },
  {
    name: OPEN_PAGE,
    description:
      'Shows the user a link to a page of this app. Use it when the user asks for a link or wants to open a page. The app writes the link, so do not write an address in the reply. Only the user can open these pages; they cannot be shared.',
    confirm: false,
    fields: {
      page: {
        description:
          'HOME is the feed, PERSONAS is the list of all personas, PERSONA is the page of one persona, ACCOUNT is the private account, POST is one post',
        required: true,
        options: ['HOME', 'PERSONAS', 'PERSONA', 'ACCOUNT', 'POST'],
      },
      personaId: {
        description: 'Id of the persona, only for PERSONA. Leave out for the current persona',
      },
      section: {
        description: 'Part of the persona page, only for PERSONA. Posts are in posts',
        options: STUDIO_SECTIONS,
      },
      postId: {
        description:
          'Id of the post, always needed for POST. Without an id, search for the post first',
      },
    },
  },
];

// ----------------------------------------------------------------------
// Forms

/** How the form shows each field. A list field holds an array of texts. */
export const FIELD_CONFIG = {
  network: { required: true, choices: NETWORK_CHOICES },
  title: { maxLength: 255, required: true },
  description: { multiline: true },
  displayName: { maxLength: 150, required: true },
  headline: { maxLength: 255 },
  bio: { maxLength: 5000, multiline: true },
  skills: { list: true },
  hobbies: { list: true },
  languages: { list: true, options: LANGUAGE_OPTIONS },
};

const FORM_FIELDS = {
  CREATE_POST: ['network', 'title', 'description'],
  UPDATE_POST: ['title', 'description'],
  CREATE_PERSONA: ['displayName', 'headline', 'bio', 'network'],
  UPDATE_PERSONA: ['displayName', 'headline', 'bio', 'network'],
  ADD_PERSONA_DETAILS: ['skills', 'hobbies', 'languages'],
};

/** Fields the user cannot type. Without them the assistant has to ask or search first. */
const ID_FIELDS = {
  UPDATE_POST: ['postId'],
  DELETE_POST: ['postId'],
  UPDATE_PERSONA: ['personaId'],
  DEACTIVATE_PERSONA: ['personaId'],
  ACTIVATE_PERSONA: ['personaId'],
  ADD_PERSONA_DETAILS: ['personaId'],
  REMOVE_PERSONA_DETAIL: ['personaId', 'type', 'detailId'],
};

const DETAIL_LISTS = [
  { field: 'skills', api: personaSkillApi, toBody: (name) => ({ name }), nameOf: (row) => row.name },
  { field: 'hobbies', api: personaHobbyApi, toBody: (name) => ({ name }), nameOf: (row) => row.name },
  {
    field: 'languages',
    api: personaLanguageApi,
    toBody: (language) => ({ language }),
    nameOf: (row) => row.language,
  },
];

const DETAIL_TYPES = { SKILL: 'skills', HOBBY: 'hobbies', LANGUAGE: 'languages' };

const detailList = (field) => DETAIL_LISTS.find((list) => list.field === field);
const sameId = (a, b) => String(a) === String(b);
const itemKey = (field, name) => `${field}:${name.trim().toLowerCase()}`;

/** Unknown names count as a change, so the app never carries them out without the user. */
export const isSearch = (name) =>
  name !== OPEN_PAGE &&
  ACTIONS.some((action) => action.name === name && action.confirm === false);

export const isPersonaAction = (name) => name.includes('PERSONA');

export const formFields = (card) => FORM_FIELDS[card.name] ?? [];

export const hasPhotos = (card) => card.name === 'CREATE_POST';

export const hasAvatar = (card) => card.name === 'CREATE_PERSONA';

/** True when the new persona exists, but its photo is not saved yet. */
export const isPartlySaved = (card) => Boolean(card?.saved?.personaId);

export class TargetNotFoundError extends Error {}

function toItems(field, text) {
  const { options } = FIELD_CONFIG[field];
  const seen = new Set();
  return String(text ?? '')
    .split(',')
    .map((item) => (options ? item.trim().toUpperCase() : item.trim()))
    .filter((item) => {
      const key = item.toLowerCase();
      if (!item || seen.has(key) || (options && !options.includes(item))) return false;
      seen.add(key);
      return true;
    });
}

const MAX_POST_PAGES = 10;

/** lin-auth has no API for one post, so this looks through the persona's own posts. */
async function findOwnPost(personaId, postId) {
  let cursor;
  for (let page = 0; page < MAX_POST_PAGES; page += 1) {
    const result = await listPersonaPosts(personaId, { limit: 50, cursor });
    const post = result?.items?.find((item) => sameId(item.id, postId));
    if (post) return post;
    if (!result?.hasNext || !result.nextCursor) break;
    cursor = result.nextCursor;
  }
  throw new TargetNotFoundError();
}

async function findPersona(personas, personaId) {
  const persona = (await personas)?.find((item) => sameId(item.id, personaId));
  if (!persona) throw new TargetNotFoundError();
  return persona;
}

async function fetchDetails(personaId) {
  const lists = await Promise.all(DETAIL_LISTS.map(({ api }) => api.list(personaId)));
  return Object.fromEntries(DETAIL_LISTS.map(({ field }, index) => [field, lists[index] ?? []]));
}

/**
 * Loads the post or persona the action is about and fills in the form. The id comes from the AI,
 * so nothing can be changed before lin-auth confirms that it is the user's own.
 *
 * Returns null when an id is missing, and throws TargetNotFoundError when there is no such item.
 */
export async function prepareCard(action, currentPersona) {
  const { name } = action;
  const currentPersonaId = currentPersona.id;
  const data = action.data ?? {};

  if (!ACTIONS.some((option) => option.name === name)) return null;
  if ((ID_FIELDS[name] ?? []).some((field) => !data[field])) return null;

  let target = null; // { id, label }
  let original = {};
  let existing = null;
  const networks = name === 'CREATE_POST' ? postChoicesOf(currentPersona.network) : NETWORK_CHOICES;

  if (name === 'UPDATE_POST' || name === 'DELETE_POST') {
    const post = await findOwnPost(currentPersonaId, data.postId);
    target = {
      id: post.id,
      label: post.title || post.description?.slice(0, 80) || '',
      createdAt: post.createdAt,
    };
    original = { title: post.title ?? '', description: post.description ?? '' };
  } else if (name === 'ACTIVATE_PERSONA') {
    const persona = await findPersona(fetchInactivePersonas(), data.personaId);
    target = { id: persona.id, label: persona.displayName ?? '' };
  } else if (name !== 'CREATE_POST' && name !== 'CREATE_PERSONA') {
    const persona = await findPersona(fetchPersonas(), data.personaId);
    target = { id: persona.id, label: persona.displayName ?? '' };
    original = {
      displayName: persona.displayName ?? '',
      headline: persona.headline ?? '',
      bio: persona.bio ?? '',
      network: persona.network ?? 'BOTH',
    };
  }

  // The same start value as in the form on the page
  if (name === 'CREATE_PERSONA') original = { network: 'SOCIAL' };

  if (name === 'ADD_PERSONA_DETAILS') {
    existing = await fetchDetails(target.id);
  }

  if (name === 'REMOVE_PERSONA_DETAIL') {
    const list = detailList(DETAIL_TYPES[data.type]);
    const row = (await list?.api.list(target.id))?.find((item) => sameId(item.id, data.detailId));
    if (!row) throw new TargetNotFoundError();
    target = { ...target, detail: { id: row.id, type: data.type, label: list.nameOf(row) } };
  }

  const values = {};
  (FORM_FIELDS[name] ?? []).forEach((field) => {
    const { list, choices } = FIELD_CONFIG[field];
    values[field] = list
      ? toItems(field, data[field])
      : String(data[field] ?? original[field] ?? '');
    // Without a valid choice the field is empty, so the user has to choose
    if (choices && !networks.includes(values[field])) {
      values[field] = original[field] ?? (networks.length === 1 ? networks[0] : '');
    }
  });

  if (existing) {
    DETAIL_LISTS.forEach(({ field, nameOf }) => {
      const names = new Set(existing[field].map((row) => itemKey(field, nameOf(row))));
      values[field] = values[field].filter((item) => !names.has(itemKey(field, item)));
    });
  }

  return {
    name,
    personaId: currentPersonaId,
    target,
    original,
    existing,
    networks,
    values,
    files: [],
    saved: null,
    failed: [],
    error: null,
  };
}

/** True when both cards are about the same thing, so chosen photos stay after an AI correction. */
export const isSameCard = (a, b) =>
  Boolean(a && b) && a.name === b.name && sameId(a.target?.id, b.target?.id);

export const isTooLong = (field, value) => {
  const { maxLength } = FIELD_CONFIG[field];
  return maxLength != null && value.length > maxLength;
};

export function canSubmit(card) {
  const fields = formFields(card);
  if (!fields.length) return true;

  const textFields = fields.filter((field) => !FIELD_CONFIG[field].list);
  const isValid = textFields.every((field) => {
    const value = card.values[field];
    return !isTooLong(field, value) && (!FIELD_CONFIG[field].required || value.trim());
  });
  if (!isValid) return false;

  if (card.name === 'ADD_PERSONA_DETAILS') {
    return fields.some((field) => card.values[field].length > 0);
  }
  if (card.name === 'UPDATE_POST' || card.name === 'UPDATE_PERSONA') {
    return fields.some((field) => card.values[field].trim() !== card.original[field].trim());
  }
  return true;
}

const MAX_DRAFT_LENGTH = 9000;

/** The open form, so the user can say "make it shorter". */
export function toDraft(card) {
  if (!card) return undefined;

  const data = {};
  formFields(card).forEach((field) => {
    const value = card.values[field];
    const text = Array.isArray(value) ? value.join(', ') : value.trim();
    if (text) data[field] = text;
  });

  const ids = ID_FIELDS[card.name] ?? [];
  if (ids.includes('postId')) data.postId = String(card.target.id);
  if (ids.includes('personaId')) data.personaId = String(card.target.id);
  if (ids.includes('detailId')) {
    data.type = card.target.detail.type;
    data.detailId = String(card.target.detail.id);
  }

  const length = Object.entries(data).reduce((sum, [key, value]) => sum + key.length + value.length, 0);
  return length > MAX_DRAFT_LENGTH ? undefined : { name: card.name, data };
}

// ----------------------------------------------------------------------
// Links. The AI only chooses the page, so it cannot write a wrong or unsafe address.

/**
 * Returns { path, page, name }, or null when there is no such page.
 * Throws TargetNotFoundError when the persona is not one of the user's active ones, and
 * lin-auth's own error when the persona cannot see the post.
 */
export async function resolvePage(data, currentPersonaId) {
  switch (data?.page) {
    case 'HOME':
      return { path: paths.main.home, page: 'HOME' };
    case 'PERSONAS':
      return { path: paths.persona.manage, page: 'PERSONAS' };
    case 'ACCOUNT':
      return { path: paths.profile.root, page: 'ACCOUNT' };
    case 'PERSONA': {
      const persona = await findPersona(fetchPersonas(), data.personaId || currentPersonaId);
      const section = STUDIO_SECTIONS.includes(data.section) ? data.section : undefined;
      return {
        path: paths.persona.studio(persona.id, section),
        page: 'PERSONA',
        name: persona.displayName ?? '',
      };
    }
    case 'POST': {
      const postId = Number(data.postId);
      if (!postId) return null;
      const post = await getPersonaPost(currentPersonaId, postId);
      return { path: paths.main.post(post.id), page: 'POST', name: post.title ?? '' };
    }
    default:
      return null;
  }
}

/** Where the user can see a finished change, or null when there is nothing left to see. */
export function resultPath(card, result) {
  switch (card.name) {
    case 'CREATE_POST':
    case 'UPDATE_POST':
      return paths.persona.studio(card.personaId, 'posts');
    case 'DELETE_POST':
    case 'DEACTIVATE_PERSONA':
      return null;
    default:
      return paths.persona.studio(result.personaId);
  }
}

// ----------------------------------------------------------------------
// Searches

const MAX_RESULT_LENGTH = 9500;
const MAX_TEXT_LENGTH = 8000;

function cutText(text, maxLength) {
  return text && text.length > maxLength
    ? { description: text.slice(0, maxLength), descriptionCut: true }
    : { description: text ?? null };
}

/** Sends as much text as fits in one result: all of it for one post, less for a long list. */
function postsResult(posts) {
  let maxLength = MAX_TEXT_LENGTH;
  let result;
  do {
    result = {
      posts: posts.map((post) => ({
        id: post.id,
        title: post.title,
        network: post.network,
        author: post.personaName,
        createdAt: post.createdAt,
        ...cutText(post.description, maxLength),
      })),
    };
    maxLength = Math.floor(maxLength / 2);
  } while (JSON.stringify(result).length > MAX_RESULT_LENGTH && maxLength > 0);
  return result;
}

function personasResult(personas) {
  let maxLength = MAX_TEXT_LENGTH;
  let result;
  do {
    result = {
      personas: personas.map(({ id, displayName, headline, bio, network }) => ({
        id,
        displayName,
        headline,
        network,
        bio: bio && bio.length > maxLength ? `${bio.slice(0, maxLength)}...` : bio,
      })),
    };
    maxLength = Math.floor(maxLength / 2);
  } while (JSON.stringify(result).length > MAX_RESULT_LENGTH && maxLength > 0);
  return result;
}

async function search(name, data, persona) {
  const personaId = persona.id;
  switch (name) {
    case 'FIND_POSTS_FOR_ME': {
      const feeds = feedsOf(persona.network);
      const page = await listPersonaFeed(personaId, {
        mode: feeds.includes(data.network) ? data.network : feeds[0],
        sort: 'FOR_YOU',
        limit: 10,
      });
      return postsResult(page?.items ?? []);
    }
    case 'FIND_MY_POSTS': {
      const page = await listPersonaPosts(personaId, {
        keyword: data.keyword || undefined,
        limit: 10,
      });
      return postsResult(page?.items ?? []);
    }
    case 'FIND_PERSONAS':
      return personasResult(
        (await (data.active === 'false' ? fetchInactivePersonas() : fetchPersonas())) ?? []
      );
    case 'FIND_PERSONA_DETAILS': {
      const id = data.personaId || personaId;
      await fetchPersona(id);
      const details = await fetchDetails(id);
      return Object.fromEntries(
        DETAIL_LISTS.map(({ field, nameOf }) => [
          field,
          details[field].map((row) => ({ id: row.id, name: nameOf(row) })),
        ])
      );
    }
    default:
      throw new Error(`Unknown search: ${name}`);
  }
}

/** Never throws: the assistant gets the error and can explain it. */
export async function runSearch(action, persona) {
  try {
    const result = await search(action.name, action.data ?? {}, persona);
    const content = JSON.stringify(result);
    return content.length > MAX_RESULT_LENGTH ? content.slice(0, MAX_RESULT_LENGTH) : content;
  } catch (error) {
    return JSON.stringify({ success: false, error: getApiErrorMessage(error) });
  }
}

// ----------------------------------------------------------------------
// Changes. Only called after the user presses the button in the form.

/** One call for each item. `saved.items` holds the finished ones, so a retry does not add them twice. */
async function addDetails(personaId, values, saved) {
  const failed = [];

  for (const { field, api, toBody } of DETAIL_LISTS) {
    for (const item of values[field]) {
      const key = itemKey(field, item);
      if (saved.items.includes(key)) continue;
      try {
        await api.create(personaId, toBody(item));
        saved.items.push(key);
      } catch (error) {
        failed.push({ field, item, message: getApiErrorMessage(error) });
      }
    }
  }

  return failed;
}

/**
 * Returns { result, saved, failed }. `failed` holds the details or the photo that could not be saved.
 * Throws when nothing was saved.
 */
export async function runChange(card) {
  const { name, personaId, target, values, original } = card;
  const saved = { personaId: null, items: [], ...card.saved };
  saved.items = [...saved.items];

  switch (name) {
    case 'CREATE_POST': {
      const postId = await createPersonaPostWithMedia(personaId, values, card.files);
      return { result: { postId }, failed: [] };
    }
    case 'UPDATE_POST': {
      const body = { title: values.title.trim() };
      if (values.description.trim() !== original.description.trim()) {
        body.description = values.description.trim();
      }
      await updatePersonaPost(personaId, target.id, body);
      return { result: { postId: target.id }, failed: [] };
    }
    case 'DELETE_POST':
      await deletePersonaPost(personaId, target.id);
      return { result: { postId: target.id }, failed: [] };

    case 'CREATE_PERSONA': {
      if (!saved.personaId) {
        saved.personaId = await createPersona({
          displayName: values.displayName.trim(),
          headline: values.headline.trim() || null,
          bio: values.bio.trim() || null,
          network: values.network,
        });
      }
      const failed = [];
      if (card.files[0]) {
        try {
          await updatePersonaAvatar(saved.personaId, card.files[0]);
        } catch (error) {
          failed.push({ field: 'avatar', item: 'photo', message: getApiErrorMessage(error) });
        }
      }
      return { result: { personaId: saved.personaId }, saved, failed };
    }
    case 'UPDATE_PERSONA': {
      const body = {};
      formFields(card).forEach((field) => {
        const value = values[field].trim();
        if (value !== original[field].trim()) body[field] = value;
      });
      await updatePersona(target.id, body);
      return { result: { personaId: target.id }, failed: [] };
    }
    case 'DEACTIVATE_PERSONA':
      await deletePersona(target.id);
      return { result: { personaId: target.id }, failed: [] };

    case 'ACTIVATE_PERSONA':
      await activatePersona(target.id);
      return { result: { personaId: target.id }, failed: [] };

    case 'ADD_PERSONA_DETAILS': {
      const failed = await addDetails(target.id, values, saved);
      return { result: { personaId: target.id }, saved, failed };
    }
    case 'REMOVE_PERSONA_DETAIL':
      await detailList(DETAIL_TYPES[target.detail.type]).api.remove(target.id, target.detail.id);
      return { result: { personaId: target.id, removed: target.detail.label }, failed: [] };

    default:
      throw new Error(`Unknown action: ${name}`);
  }
}
