import { createContext, useContext } from 'react';

// ----------------------------------------------------------------------

export const AssistantContext = createContext(null);

/** The chat that the LIN AI page and the small panel share. */
export function useAssistantChat() {
  const context = useContext(AssistantContext);

  if (!context) {
    throw new Error('useAssistantChat must be used within AssistantProvider');
  }

  return context;
}
