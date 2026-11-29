import { Link } from 'react-router';
import { useResearch } from '../../research/session';
import { catalog, content } from '../../content';
import { OUTLOOK_LIMIT, periodYears } from '../../rules/outlook';
import { assessmentConfig, FRAMEWORK_IDS, INTEREST_PROFILER_URL } from '../../rules/assessments';
import { Disclosure } from '../components/Disclosure';
import { longDate } from '../dates';
import { Page } from '../components/Page';
import { MAPPING } from '../components/SourceDrawer';

export function About() {
  const research = useResearch();
  const { source } = content.onet;
  const { attribution, outlook } = content;
  const [outlookFrom, outlookTo] = periodYears(outlook.source.period);
  const reviewed = content.stories.filter((story) => story.humanReviewStatus !== 'not_reviewed').length;
  return (
    <Page title="About and sources" lead={<p className="lead">What Career Clarity is built from, what it does not claim, and where every job figure comes from.</p>}>
      <div className="sections">
        <section className="stack-sm" aria-labelledby="stories">
          <h2 id="stories">What the stories are</h2>
          <p>Every story is a made-up example written for Career Clarity. None is an interview. The settings, feelings and schedules are invented, and there are no real names, employers or photographs.</p>
          <p>{content.claims}</p>
          <p>
            Review status: {reviewed === 0 ? `pending for all ${content.stories.length} stories. No one who does this work has reviewed them yet.` : `${reviewed} of ${content.stories.length} stories have been reviewed by someone who does the work; the rest are pending.`} The automated checks in this app test structure and wording limits. They are not a review by workers.
          </p>
          <p>The app shows {content.roles.length} roles. That is a small sample of the kinds of work that exist, not a full career finder, and no pay figures are supplied.</p>
        </section>

        <section className="stack-sm" aria-labelledby="onet">
          <h2 id="onet">Job facts and O*NET</h2>
          <p>
            The figures under "About this job" come from the <a href={source.url} rel="noreferrer">{source.name}</a> (version {source.databaseVersion}, retrieved {longDate(source.retrievedAt)}). They are shares of the workers or occupational experts O*NET surveyed. They describe an occupation, never you, and the surveys are small.
          </p>
          <p>{source.attribution}</p>
          <p>What was changed: {source.modifications}</p>
          <p>{attribution.text}</p>
          <p>{attribution.changeDisclosure}</p>
          <ul className="plain-list">
            <li>
              <a href={source.licenseUrl} rel="noreferrer">
                Creative Commons Attribution 4.0 license
              </a>
            </li>
            <li>
              <a href={source.licenseTermsUrl} rel="noreferrer">
                O*NET database license terms
              </a>
            </li>
            <li>
              <a href={attribution.sourceUrl} rel="noreferrer">
                O*NET OnLine
              </a>{' '}
              and its{' '}
              <a href={attribution.exceptionsUrl} rel="noreferrer">
                license page
              </a>
            </li>
          </ul>
        </section>

        <section className="stack-sm" aria-labelledby="outlook">
          <h2 id="outlook">Job outlook and BLS</h2>
          <p>
            The sentences under "Job outlook" come from the {outlook.source.name} for {outlookFrom} to {outlookTo}, released {longDate(outlook.source.releasedAt)} and read for this app on {longDate(outlook.source.accessedAt)}. Each figure is copied from the BLS table for one occupation. For all occupations together BLS projects {outlook.allOccupationsChangePercent.toFixed(1)}% growth over the same years.
          </p>
          <p>{OUTLOOK_LIMIT} BLS says its projections are not intended to be a forecast of what the future will be. It assumes technology will keep advancing at about its past pace, and it says the uncertainty about the effects of AI remains very high (<a href="https://www.bls.gov/emp/factsheets/ai-impacts.htm" rel="noreferrer">BLS on AI and its projections</a>). A projection for a whole occupation says nothing about one person, one employer or one town.</p>
          <p>{outlook.source.aiExposureNote}</p>
          <p>The outlook is shown as a fact about the job, the same way for growing and shrinking occupations. It is never used to suggest, sort or hide a role.</p>
          <ul className="plain-list">
            <li>
              <a href={outlook.source.url} rel="noreferrer">
                BLS: AI exposure categories and the {outlook.source.period} projections
              </a>
            </li>
            <li>
              <a href={Object.values(outlook.occupations)[0]?.sourceUrl} rel="noreferrer">
                The BLS table the figures are copied from (spreadsheet)
              </a>
            </li>
          </ul>
        </section>

        <section className="stack-sm" aria-labelledby="roles">
          <h2 id="roles">Each role's source</h2>
          <p>Each role leans on one O*NET occupation for its general tasks and its figures. Where that occupation is broader than the role, it says so.</p>
          <ul className="source-list">
            {catalog.roles().map((role) => (
              <li key={role.id} className="stack-xs">
                <h3>{role.title}</h3>
                <p>
                  O*NET {role.occupationCode} {role.occupationTitle}. {MAPPING[role.mappingKind]}
                </p>
                <p className="meta">{role.mappingNote}</p>
                {catalog.outlookForRole(role.id) && (
                  <p className="meta">
                    Job outlook: BLS {catalog.outlookForRole(role.id)!.soc} {catalog.outlookForRole(role.id)!.title}.
                  </p>
                )}
                {catalog.sourcesFor(role).map((item) => (
                  <p key={item.id} className="meta">
                    <a href={item.url} rel="noreferrer">
                      {item.title} profile
                    </a>
                    , {item.publisher}. Checked {longDate(item.checkedAt)}. It supports: {item.supports.charAt(0).toLowerCase() + item.supports.slice(1)}
                  </p>
                ))}
              </li>
            ))}
          </ul>
        </section>

        <section className="stack-sm" aria-labelledby="results">
          <h2 id="results">Results you bring from other assessments</h2>
          <p>You can enter results you already have from four frameworks. Whatever you enter is your own report: the app does not run these assessments, check your results or reproduce their reports, and it never treats a result as a fact about you or as evidence that a job would suit you.</p>
          <p>Career Clarity is independent. It is not affiliated with, endorsed by or approved by the owners of these assessments, and their names belong to them.</p>
          <ul className="plain-list">
            {FRAMEWORK_IDS.map((framework) => (
              <li key={framework}>
                {assessmentConfig.frameworks[framework].label}:{' '}
                {assessmentConfig.frameworks[framework].sourceUrls.map((url, index) => (
                  <span key={url}>
                    {index > 0 && ', '}
                    <a href={url} rel="noreferrer">
                      {new URL(url).hostname.replace(/^www\./, '')}
                      {assessmentConfig.frameworks[framework].sourceUrls.length > 1 ? ` (${index + 1})` : ''}
                    </a>
                  </span>
                ))}
              </li>
            ))}
          </ul>
          <p>
            The free O*NET Interest Profiler lives on its own site: <a href={INTEREST_PROFILER_URL} rel="noreferrer">onetinterestprofiler.org</a>.
          </p>
        </section>

        <section className="stack-sm" aria-labelledby="claims">
          <h2 id="claims">What this app does not claim</h2>
          <ul className="plain-list">
            <li>It does not measure ability, and it does not predict how a job would go for you.</li>
            <li>It shows no score or percentage about you. Suggestions are places to look, with the reasons in words.</li>
            <li>A short written task only shows a small part of the work. It cannot show the physical, people or workplace side of a job.</li>
            <li>Entry questions are things to check with an employer or a training provider, not rulings on who can do the work.</li>
          </ul>
        </section>

        <section className="stack-sm" aria-labelledby="device">
          <h2 id="device">What stays on this device</h2>
          <p>Your answers, notes, results and plans are saved in this browser only. Nothing is sent to a server, there is no account and there are no analytics. Clearing your browser data removes it.</p>
          {research && <p>A research session is on. This browser is also keeping a record of what is opened and answered, until it is saved as a file or erased.</p>}
          <p>
            <Link to="/settings">Settings and your data</Link>
          </p>
        </section>

        <section className="stack-sm" aria-labelledby="credits">
          <h2 id="credits">Fonts and icons</h2>
          <p>
            Headings are set in Lora and text in Work Sans, both under the{' '}
            <a href="https://openfontlicense.org/" rel="noreferrer">
              SIL Open Font License 1.1
            </a>{' '}
            and served from this site through the Fontsource packages. The icons were drawn for this app.
          </p>
          <Disclosure summary="Technical details">
            <p>
              Content version {content.contentVersion}. Assessment wording version {assessmentConfig.configVersion}.
            </p>
          </Disclosure>
        </section>
      </div>
    </Page>
  );
}
