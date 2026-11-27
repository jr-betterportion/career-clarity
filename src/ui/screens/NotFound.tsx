import type { ReactNode } from 'react';
import { LinkButton } from '../components/Button';
import { Page } from '../components/Page';

/** Any address the app does not have. Also the shape of the "not available" state for stories. */
export function NotFound({ title = 'That page is not here', children }: { title?: string; children?: ReactNode }) {
  return (
    <Page title={title}>
      <div className="stack">
        {children ?? <p className="lead">The address may be mistyped, or the page may have moved. Nothing you have saved is affected.</p>}
        <div className="actions">
          <LinkButton to="/" variant="primary" main>
            Go to Explore
          </LinkButton>
          <LinkButton to="/library" main>
            Browse all examples
          </LinkButton>
        </div>
      </div>
    </Page>
  );
}
