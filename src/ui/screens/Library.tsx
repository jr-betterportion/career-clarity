import { useEffect, useState } from 'react';
import { catalog, content, type Story } from '../../content';
import { roleTaskMixNotes } from '../../rules/taskmix';
import { useAppState } from '../../state/useAppState';
import { Button } from '../components/Button';
import { EmptyState } from '../components/EmptyState';
import { TextField } from '../components/Field';
import { Icon } from '../components/Icon';
import { Page } from '../components/Page';
import { StoryCard } from '../components/StoryCard';
import { useMedia, WIDE } from '../useMedia';

/** Kept for this visit only (not in the URL, not in storage) so Back from a story returns to the same list. */
let remembered: { query: string; filters: string[] } = { query: '', filters: [] };

const ALL: { story: Story; haystack: string }[] = catalog.roles().flatMap((role) =>
  catalog.storiesForRole(role.id).map((story) => ({
    story,
    haystack: [role.title, story.setting, story.hook, ...story.activities.map((activity) => activity.label)].join('\n').toLowerCase(),
  })),
);

export function Library() {
  const { state } = useAppState();
  const [query, setQuery] = useState(remembered.query);
  const [filters, setFilters] = useState(remembered.filters);
  useEffect(() => {
    remembered = { query, filters };
  }, [query, filters]);

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = ALL.filter(({ story, haystack }) => words.every((word) => haystack.includes(word)) && filters.every((id) => story.activities.some((activity) => activity.featureId === id)));
  const filtering = words.length > 0 || filters.length > 0;
  const reset = () => {
    setQuery('');
    setFilters([]);
  };
  const ticked = state.dislikes?.ticked ?? [];
  const reacted = new Set(state.signals.map((signal) => signal.scope));
  const wide = useMedia(WIDE);

  return (
    <Page title="All examples" width="library" lead={<p className="lead">{content.stories.length} made-up working days across {content.roles.length} roles, each in two settings.</p>}>
      <div className="stack">
        <div className="library-tools stack">
          <TextField label="Search roles, opening lines and tasks" type="search" wrapClassName="search" before={<Icon name="search" />} value={query} onChange={(event) => setQuery(event.target.value)} autoComplete="off" enterKeyHint="search" />
          <div className="cluster cluster--loose">
            <p role="status">{filtering ? `${results.length} of ${ALL.length} examples match` : `Showing all ${ALL.length} examples`}</p>
            {filtering && results.length > 0 && (
              <Button variant="quiet" onClick={reset}>
                Clear search and filters
              </Button>
            )}
          </div>
          {/* Eight wrapping chips would push the first card off a phone screen, so they open on request there. */}
          <details className="disclosure disclosure--flush" open={wide || undefined}>
            <summary>
              <Icon name="chevron" />
              <span>Filter by kind of task{filters.length > 0 ? ` (${filters.length} on)` : ''}</span>
            </summary>
            <div className="disclosure__body">
              <div className="cluster" role="group" aria-label="Show examples that include">
                {content.activityFeatures.map((feature) => {
                  const on = filters.includes(feature.id);
                  return (
                    <button key={feature.id} type="button" className="toggle" aria-pressed={on} onClick={() => setFilters(on ? filters.filter((id) => id !== feature.id) : [...filters, feature.id])}>
                      <Icon name="check" size={16} />
                      {feature.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </details>
        </div>
        {results.length > 0 ? (
          <div className="card-grid card-grid--3">
            {results.map(({ story }) => (
              <StoryCard key={story.id} story={story} level="h2" reacted={reacted.has(story.id)} headsUps={roleTaskMixNotes(story.roleId, ticked).headsUps} />
            ))}
          </div>
        ) : (
          <EmptyState
            title={query.trim() ? `No examples match "${query.trim()}"${filters.length ? ' with those filters' : ''}.` : 'No examples include all of those tasks.'}
            action={
              <Button variant="primary" main onClick={reset}>
                Clear search and filters
              </Button>
            }
          >
            <p>{filters.length > 0 ? 'Each example covers only a few kinds of task, so several filters together can rule everything out.' : 'Try a role name, a setting or a task, such as "clinic" or "records".'}</p>
          </EmptyState>
        )}
      </div>
    </Page>
  );
}
