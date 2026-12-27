import { useAssistant } from './useAssistant';
import { AssistantContext } from './useAssistantChat';

// ----------------------------------------------------------------------

/** Keeps the chat while the user moves between pages. */
export function AssistantProvider({ children }) {
  const chat = useAssistant();

  return <AssistantContext.Provider value={chat}>{children}</AssistantContext.Provider>;
}
