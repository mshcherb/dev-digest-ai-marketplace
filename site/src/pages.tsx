import type { FormEvent } from 'react';
import { Body, Command, Highlight, InlineCode, InstallCommand, ReleaseState, ReleaseTitle, TypeBadge } from './components';
import { githubUrl, TYPE_LABELS, TYPES, type Artifact, type Catalog, type Plugin, type Type } from './data';
import { Markdown } from './markdown';
import { artifactHref, pluginHref, replaceHash, searchHref } from './router';
import type { Search } from './search';

const connectCommand = (catalog: Catalog) => `/plugin marketplace add ${catalog.marketplace.repo}`;

/** Types that exist in this catalog. */
const usedTypes = (catalog: Catalog) => TYPES.filter((type) => catalog.stats[TYPE_LABELS[type].stat] > 0);

export function HomePage({ catalog }: { catalog: Catalog }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    window.location.hash = searchHref(String(new FormData(event.currentTarget).get('q')).trim());
  }
  return (
    <>
      <h1>{catalog.marketplace.name}</h1>
      <p className="lead">{catalog.marketplace.description}</p>
      <form role="search" className="search" onSubmit={submit}>
        <input type="search" name="q" aria-label="Search the catalog" placeholder="Search plugins, agents and skills" />
        <button type="submit">Search</button>
      </form>
      <ul className="counters" aria-label="Contents by type">
        {usedTypes(catalog).map((type) => (
          <li key={type}>
            <a href={searchHref('', type)}>
              <strong>{catalog.stats[TYPE_LABELS[type].stat]}</strong> {TYPE_LABELS[type].many}
            </a>
          </li>
        ))}
      </ul>
      <section>
        <h2>Connect the marketplace</h2>
        <p>Run this in a Claude Code session, then install a plugin from its page.</p>
        <Command text={connectCommand(catalog)} />
        <p>
          <a href="#/getting-started">Getting started</a>
        </p>
      </section>
      <section>
        <h2>What’s new</h2>
        <ul className="rows">
          {catalog.releases.slice(0, 4).map((release) => (
            <li key={`${release.plugin} ${release.version}`}>
              <ReleaseTitle release={release} /> <ReleaseState release={release} />
            </li>
          ))}
        </ul>
        <p>
          <a href="#/whats-new">All releases</a>
        </p>
      </section>
    </>
  );
}

export function SearchPage({ catalog, search, q, type }: { catalog: Catalog; search: Search; q: string; type: Type | null }) {
  const all = search(q);
  const hits = type ? all.filter((hit) => hit.type === type) : all;
  const filters: (Type | null)[] = [null, ...usedTypes(catalog)];
  return (
    <>
      <h1>Search</h1>
      <div role="search" className="search">
        <input
          type="search"
          aria-label="Search the catalog"
          placeholder="Search plugins, agents and skills"
          data-autofocus
          value={q}
          onChange={(event) => replaceHash(searchHref(event.target.value, type))}
        />
      </div>
      <div role="group" aria-label="Filter by type" className="filters">
        {filters.map((filter) => (
          <button
            key={filter ?? 'all'}
            type="button"
            aria-pressed={filter === type}
            onClick={() => replaceHash(searchHref(q, filter))}
          >
            {filter ? TYPE_LABELS[filter].many : 'All'} ({filter ? all.filter((hit) => hit.type === filter).length : all.length})
          </button>
        ))}
      </div>
      <p role="status" className="muted">
        {hits.length === 1 ? '1 result' : `${hits.length} results`}
      </p>
      {hits.length === 0 ? (
        <div className="notice">
          <p>
            Nothing found{q.trim() && <> for “{q.trim()}”</>}
            {type && <> in {TYPE_LABELS[type].many}</>}.
          </p>
          <button type="button" onClick={() => replaceHash(searchHref(''))}>
            Reset search
          </button>
        </div>
      ) : (
        <ul className="results">
          {hits.map((hit) => (
            <li key={hit.id}>
              <h2>
                <a href={hit.href}>
                  <Highlight text={hit.name} terms={hit.terms} />
                </a>
              </h2>
              <p className="muted">
                <TypeBadge type={hit.type} />
                {hit.plugin && <> in {hit.plugin}</>}
              </p>
              <p className="clamp">
                <Highlight text={hit.description} terms={hit.terms} />
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

export function PluginPage({ catalog, plugin }: { catalog: Catalog; plugin: Plugin }) {
  const { marketplace, artifacts, releases } = catalog;
  const release = releases.find((r) => r.plugin === plugin.name && r.version === plugin.version);
  const contents = artifacts.filter((a) => a.plugin === plugin.name);
  return (
    <>
      <p className="muted">
        <TypeBadge type="plugin" />
      </p>
      <h1>{plugin.name}</h1>
      <p className="lead">{plugin.description}</p>
      <InstallCommand plugin={plugin.name} marketplace={marketplace.name} />
      <dl className="meta">
        <dt>Version</dt>
        <dd>
          {plugin.version} {release && <ReleaseState release={release} />}
        </dd>
        <dt>Owner</dt>
        <dd>{plugin.owner}</dd>
        <dt>Licence</dt>
        <dd>{plugin.license ?? 'Not stated'}</dd>
        {plugin.keywords.length > 0 && (
          <>
            <dt>Keywords</dt>
            <dd>{plugin.keywords.join(', ')}</dd>
          </>
        )}
        <dt>Source</dt>
        <dd>
          <a href={githubUrl(marketplace.repo, plugin.source, 'tree')} rel="noopener">
            {plugin.source} on GitHub
          </a>
        </dd>
      </dl>
      <section>
        <h2>Dependencies</h2>
        {plugin.dependencies.length === 0 ? (
          <p>None.</p>
        ) : (
          <ul className="rows">
            {plugin.dependencies.map((dep) => (
              <li key={dep.name}>
                <a href={pluginHref(dep.name)}>{dep.name}</a> <code>{dep.version}</code>
              </li>
            ))}
          </ul>
        )}
      </section>
      {plugin.compatibility.length > 0 && (
        <section>
          <h2>Compatibility</h2>
          <dl className="meta">
            {plugin.compatibility.map((row) => (
              <div key={row.component}>
                <dt>
                  <InlineCode text={row.component} />
                </dt>
                <dd>
                  <InlineCode text={row.version} />
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
      <section>
        <h2>Contents</h2>
        {contents.length === 0 && <p>This plugin has no components yet.</p>}
        {TYPES.map((type) => ({ type, items: contents.filter((a) => a.type === type) }))
          .filter(({ items }) => items.length > 0)
          .map(({ type, items }) => (
            <div key={type}>
              <h3>
                {TYPE_LABELS[type].many} ({items.length})
              </h3>
              <ul className="rows">
                {items.map((a) => (
                  <li key={a.id}>
                    <a href={artifactHref(a.id)}>{a.name}</a> {a.userOnly && <span className="badge">User-only</span>}
                    <p className="clamp muted">{a.description}</p>
                  </li>
                ))}
              </ul>
            </div>
          ))}
      </section>
      <section>
        <h2>README</h2>
        <Body path={plugin.body} repo={marketplace.repo} dir={plugin.source} />
      </section>
    </>
  );
}

export function ArtifactPage({ catalog, artifact }: { catalog: Catalog; artifact: Artifact }) {
  const { marketplace } = catalog;
  const { plugin, source, invocation, tools, model } = artifact;
  return (
    <>
      <p className="muted">
        <TypeBadge type={artifact.type} /> in <a href={pluginHref(plugin)}>{plugin}</a>
      </p>
      <h1>{artifact.name}</h1>
      <p className="lead">{artifact.description}</p>
      {artifact.userOnly && (
        <p>
          <span className="badge">User-only</span> Runs only when you type its command; Claude does not start it.
        </p>
      )}
      <dl className="meta">
        {invocation && (
          <>
            <dt>Full name</dt>
            <dd>
              <code>{invocation}</code>
            </dd>
          </>
        )}
        {tools && (
          <>
            <dt>{artifact.type === 'agent' ? 'Tools' : 'Allowed tools'}</dt>
            <dd>{tools.join(', ') || 'None'}</dd>
          </>
        )}
        {model && (
          <>
            <dt>Model</dt>
            <dd>{model}</dd>
          </>
        )}
        <dt>Source</dt>
        <dd>
          <a href={githubUrl(marketplace.repo, source)} rel="noopener">
            {source} on GitHub
          </a>
        </dd>
      </dl>
      <section>
        <h2>Install</h2>
        <p>
          Comes with the plugin <a href={pluginHref(plugin)}>{plugin}</a>.
        </p>
        <InstallCommand plugin={plugin} marketplace={marketplace.name} />
      </section>
      <section>
        <h2>Full text</h2>
        <Body path={artifact.body} repo={marketplace.repo} dir={source.slice(0, source.lastIndexOf('/'))} />
      </section>
    </>
  );
}

export function WhatsNewPage({ catalog }: { catalog: Catalog }) {
  return (
    <>
      <h1>What’s new</h1>
      <p className="lead">All versions from the plugin changelogs. An unreleased version can still change.</p>
      {catalog.releases.map((release) => (
        <article key={`${release.plugin} ${release.version}`}>
          <h2>
            <ReleaseTitle release={release} />
          </h2>
          <p>
            <ReleaseState release={release} />
          </p>
          <Markdown
            source={release.notes}
            repo={catalog.marketplace.repo}
            dir={catalog.plugins.find((p) => p.name === release.plugin)!.source}
          />
        </article>
      ))}
    </>
  );
}

export function GettingStartedPage({ catalog }: { catalog: Catalog }) {
  const { name, repo } = catalog.marketplace;
  return (
    <>
      <h1>Getting started</h1>
      <p className="notice">
        A plugin can run code with your user privileges. Read{' '}
        <a href={githubUrl(repo, 'docs/SECURITY.md')} rel="noopener">
          the security notes
        </a>{' '}
        and the plugin’s folder before you install it.
      </p>
      <section>
        <h2>1. Connect the marketplace</h2>
        <p>In a Claude Code session:</p>
        <Command text={connectCommand(catalog)} />
      </section>
      <section>
        <h2>2. Install a plugin</h2>
        <p>
          Copy the install command from a <a href={searchHref('', 'plugin')}>plugin page</a>. It has this form:
        </p>
        <pre>
          <code>/plugin install &lt;plugin&gt;@{name}</code>
        </pre>
        <p>Claude Code installs the dependencies of the plugin too. Supported versions are on each plugin page.</p>
      </section>
      <section>
        <h2>3. Load it</h2>
        <p>
          Run <code>/reload-plugins</code> or start a new session.
        </p>
      </section>
      <section>
        <h2>Update</h2>
        <p>From the shell, refresh the catalog, then update each plugin you want:</p>
        <Command text={`claude plugin marketplace update ${name}`} />
        <pre>
          <code>
            claude plugin update &lt;plugin&gt;@{name} --scope &lt;scope&gt;
          </code>
        </pre>
        <p>
          Use the scope the plugin was installed with: <code>user</code>, <code>project</code> or <code>local</code>. Then
          restart Claude Code or run <code>/reload-plugins</code>.
        </p>
        <p>
          Auto-update is off by default for third-party marketplaces. You can turn it on in <code>/plugin</code>, on the
          Marketplaces tab.
        </p>
      </section>
    </>
  );
}

export const NotFoundPage = () => (
  <>
    <h1>Page not found</h1>
    <p>
      This address is not in the catalog. Go to the <a href="#/">home page</a> or <a href="#/search">search</a>.
    </p>
  </>
);
