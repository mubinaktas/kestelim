import { HomeLink, StateMessage } from '@/components/shell/States';
import { tr } from '@/messages/tr';

export default function NotFound() {
  return (
    <main className="px-4 py-16">
      <StateMessage icon="info" title={tr.states.notFoundTitle} action={<HomeLink />}>
        {tr.states.notFoundText}
      </StateMessage>
    </main>
  );
}
