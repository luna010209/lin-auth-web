import { PersonaEditPanel } from '../../PersonaEditPanel';
import { useActivePersona } from '../../context/ActivePersonaContext';

export function PersonaStudioOverviewSection({ personaId }) {
  const { refresh } = useActivePersona();

  // The type decides the Home tabs and the post forms, so the app needs the new one at once
  return <PersonaEditPanel personaId={personaId} onClose={undefined} onSaved={() => refresh()} />;
}
