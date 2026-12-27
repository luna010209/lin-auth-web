import { useEffect, useState } from 'react';

// ----------------------------------------------------------------------

/** How the mascot reacts to a new chat entry, and for how long. */
const REACTIONS = {
  assistant: { mood: 'talk', duration: 2000 },
  link: { mood: 'talk', duration: 2000 },
  note: { mood: 'happy', duration: 2500 },
};


/** The mascot's mood. A finished change is shown first, even while its result is still being saved. */
function useMascotMood(lastEntry, saving, isTyping) {
  const [endedId, setEndedId] = useState(null);
  const entryId = lastEntry?.id;
  // Messages from an opened chat are not new, so the mascot does not react to them
  const reaction = entryId?.startsWith('new-') ? REACTIONS[lastEntry.kind] : undefined;
  const duration = reaction?.duration;

  useEffect(() => {
    if (!duration) return undefined;
    const timer = setTimeout(() => setEndedId(entryId), duration);
    return () => clearTimeout(timer);
  }, [entryId, duration]);

  const mood = endedId === entryId ? undefined : reaction?.mood;
  if (mood === 'happy') return mood;
  if (saving) return 'think';
  return mood ?? (isTyping ? 'listen' : 'idle');
}

/** What a view of the chat needs besides the chat itself: the mascot's mood and the welcome screen. */
export function useChatMood({ entries, status, error }) {
  const [isTyping, setIsTyping] = useState(false);
  const busy = status !== 'idle';

  return {
    // While the chat waits for an answer, the mascot next to "Thinking..." thinks instead of this one
    mood: useMascotMood(entries.at(-1), status === 'saving', isTyping),
    showWelcome: entries.length === 0 && !busy && !error,
    setIsTyping,
  };
}
