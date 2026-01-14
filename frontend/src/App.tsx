import { useState, useCallback } from 'react';
import './index.css';
import type { Opportunity, SourceStatus, OpportunityCategory } from './types';
import { SOURCES, REMOTE_SOURCES, LOCAL_SOURCES, CATEGORIES } from './types';

const API_URL = import.meta.env.PROD ? 'https://gig-radar.onrender.com' : 'http://localhost:3001';

function App() {
  const [query, setQuery] = useState('');
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [sourceStatuses, setSourceStatuses] = useState<SourceStatus[]>(
    SOURCES.map(s => ({ name: s.id, displayName: s.name, status: 'idle', count: 0 }))
  );
  const [selectedSources, setSelectedSources] = useState<string[]>(SOURCES.map(s => s.id));
  const [selectedCategories, setSelectedCategories] = useState<OpportunityCategory[]>([]);
  const [fastPayOnly, setFastPayOnly] = useState(false);
  const [location, setLocation] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchMode, setSearchMode] = useState<'all' | 'remote' | 'local'>('all');

  const handleSearch = useCallback(async (searchQuery?: string) => {
    const q = searchQuery || query;
    if (selectedSources.length === 0) {
      setError('Please select at least one source');
      return;
    }

    setIsSearching(true);
    setError(null);
    setOpportunities([]);
    setSourceStatuses(prev =>
      prev.map(s =>
        selectedSources.includes(s.name)
          ? { ...s, status: 'loading', count: 0 }
          : { ...s, status: 'idle', count: 0 }
      )
    );

    try {
      const response = await fetch(`${API_URL}/api/search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query: q || 'jobs',
          sources: selectedSources,
          location,
          fastPayOnly,
        }),
      });

      if (!response.ok) throw new Error('Search failed');

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No response body');

      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.type === 'opportunity') {
                setOpportunities(prev => [...prev, data.opportunity]);
                setSourceStatuses(prev =>
                  prev.map(s => s.name === data.source ? { ...s, count: s.count + 1 } : s)
                );
              } else if (data.type === 'source_complete') {
                setSourceStatuses(prev =>
                  prev.map(s =>
                    s.name === data.source
                      ? { ...s, status: data.error ? 'error' : 'success', error: data.error }
                      : s
                  )
                );
              } else if (data.type === 'complete') {
                setIsSearching(false);
              }
            } catch { /* skip */ }
          }
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
      setSourceStatuses(prev => prev.map(s => ({ ...s, status: 'error' })));
    } finally {
      setIsSearching(false);
    }
  }, [query, selectedSources, location, fastPayOnly]);

  const filteredOpportunities = opportunities.filter(opp => {
    if (selectedCategories.length > 0 && !selectedCategories.includes(opp.category)) return false;
    if (fastPayOnly && !opp.fastPay) return false;
    return true;
  });

  const handleModeChange = (mode: 'all' | 'remote' | 'local') => {
    setSearchMode(mode);
    if (mode === 'all') {
      setSelectedSources(SOURCES.map(s => s.id));
    } else if (mode === 'remote') {
      setSelectedSources(REMOTE_SOURCES.map(s => s.id));
    } else {
      setSelectedSources(LOCAL_SOURCES.map(s => s.id));
    }
  };

  const remoteSourceIds = REMOTE_SOURCES.map(s => s.id) as string[];
  const localSourceIds = LOCAL_SOURCES.map(s => s.id) as string[];

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-zinc-950/90 backdrop-blur-xl border-b border-zinc-800/50 shadow-lg">
        <div className="max-w-6xl mx-auto px-4 py-3 sm:py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-br from-emerald-400 to-emerald-600 flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 sm:w-6 sm:h-6 text-zinc-900" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <div>
                <h1 className="text-base sm:text-lg font-bold text-white tracking-tight">GigRadar</h1>
                <p className="text-xs text-zinc-500 hidden xs:block">12 integrated sources</p>
              </div>
            </div>
            {filteredOpportunities.length > 0 && (
              <div className="text-right">
                <div className="text-xl sm:text-2xl font-bold text-emerald-400">{filteredOpportunities.length}</div>
                <div className="text-xs text-zinc-500">results</div>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        {/* Mode Selector */}
        <div className="flex gap-2 mb-4 overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
          <button
            onClick={() => handleModeChange('all')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border whitespace-nowrap ${
              searchMode === 'all'
                ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                : 'bg-zinc-800/50 text-zinc-400 border-zinc-700/50 hover:text-white'
            }`}
          >
            All Jobs (12)
          </button>
          <button
            onClick={() => handleModeChange('remote')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border whitespace-nowrap ${
              searchMode === 'remote'
                ? 'bg-violet-500/15 text-violet-400 border-violet-500/30'
                : 'bg-zinc-800/50 text-zinc-400 border-zinc-700/50 hover:text-white'
            }`}
          >
            Remote Only (9)
          </button>
          <button
            onClick={() => handleModeChange('local')}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border whitespace-nowrap ${
              searchMode === 'local'
                ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                : 'bg-zinc-800/50 text-zinc-400 border-zinc-700/50 hover:text-white'
            }`}
          >
            Local Area (3)
          </button>
        </div>

        {/* Search */}
        <div className="card p-5 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1 relative">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-zinc-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              <input
                type="text"
                placeholder="Search jobs... (e.g. developer, nursing, retail)"
                value={query}
                onChange={e => setQuery(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                className="input-field pl-12"
              />
            </div>

            {/* Location input for local searches */}
            {(searchMode === 'local' || searchMode === 'all') && (
              <input
                type="text"
                placeholder="Enter city, state, or zip code"
                value={location}
                onChange={e => setLocation(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSearch()}
                className="input-field w-full sm:w-64"
              />
            )}

            <button
              onClick={() => handleSearch()}
              disabled={isSearching}
              className="btn-primary flex items-center justify-center gap-2 min-w-[120px] sm:min-w-[130px]"
            >
              {isSearching ? (
                <>
                  <Spinner />
                  <span className="hidden xs:inline">Scanning</span>
                  <span className="xs:hidden">...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                  </svg>
                  <span>Search</span>
                </>
              )}
            </button>
            <button
              onClick={() => setShowFilters(!showFilters)}
              className={`btn-secondary flex items-center gap-2 ${showFilters ? 'border-emerald-500/50 text-emerald-400' : ''}`}
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
              </svg>
              Filters
            </button>
          </div>

          {/* Filters Panel */}
          {showFilters && (
            <div className="mt-5 pt-5 border-t border-zinc-800 space-y-5 animate-fadeIn">
              {/* Remote Sources */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-violet-400">Remote Sources (9)</span>
                  <button
                    onClick={() => {
                      const allSelected = remoteSourceIds.every(id => selectedSources.includes(id));
                      if (allSelected) {
                        setSelectedSources(prev => prev.filter(s => !remoteSourceIds.includes(s)));
                      } else {
                        setSelectedSources(prev => [...new Set([...prev, ...remoteSourceIds])]);
                      }
                    }}
                    className="text-xs text-violet-400 hover:text-violet-300"
                  >
                    {remoteSourceIds.every(id => selectedSources.includes(id)) ? 'Clear' : 'Select all'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {REMOTE_SOURCES.map(source => (
                    <button
                      key={source.id}
                      onClick={() => setSelectedSources(prev =>
                        prev.includes(source.id) ? prev.filter(s => s !== source.id) : [...prev, source.id]
                      )}
                      title={source.description}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all border ${
                        selectedSources.includes(source.id)
                          ? 'bg-violet-500/15 text-violet-400 border-violet-500/30'
                          : 'bg-zinc-800/50 text-zinc-500 border-zinc-700/50 hover:text-zinc-300'
                      }`}
                    >
                      {source.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Local Sources */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-amber-400">Local Area Sources (3)</span>
                  <button
                    onClick={() => {
                      const allSelected = localSourceIds.every(id => selectedSources.includes(id));
                      if (allSelected) {
                        setSelectedSources(prev => prev.filter(s => !localSourceIds.includes(s)));
                      } else {
                        setSelectedSources(prev => [...new Set([...prev, ...localSourceIds])]);
                      }
                    }}
                    className="text-xs text-amber-400 hover:text-amber-300"
                  >
                    {localSourceIds.every(id => selectedSources.includes(id)) ? 'Clear' : 'Select all'}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {LOCAL_SOURCES.map(source => (
                    <button
                      key={source.id}
                      onClick={() => setSelectedSources(prev =>
                        prev.includes(source.id) ? prev.filter(s => s !== source.id) : [...prev, source.id]
                      )}
                      title={source.description}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all border ${
                        selectedSources.includes(source.id)
                          ? 'bg-amber-500/15 text-amber-400 border-amber-500/30'
                          : 'bg-zinc-800/50 text-zinc-500 border-zinc-700/50 hover:text-zinc-300'
                      }`}
                    >
                      {source.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Categories */}
              <div>
                <span className="text-sm font-medium text-zinc-300 block mb-3">Categories</span>
                <div className="flex flex-wrap gap-2">
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat.id}
                      onClick={() => setSelectedCategories(prev =>
                        prev.includes(cat.id) ? prev.filter(c => c !== cat.id) : [...prev, cat.id]
                      )}
                      className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all border flex items-center gap-1.5 ${
                        selectedCategories.includes(cat.id)
                          ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30'
                          : 'bg-zinc-800/50 text-zinc-500 border-zinc-700/50 hover:text-zinc-300'
                      }`}
                    >
                      <span>{cat.icon}</span>
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Fast Pay */}
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={fastPayOnly}
                  onChange={e => setFastPayOnly(e.target.checked)}
                />
                <span className="text-sm text-zinc-300">Fast pay only (instant/same-day payment)</span>
              </label>
            </div>
          )}
        </div>

        {/* Source Status */}
        {isSearching && (
          <div className="mb-6 flex flex-wrap gap-2">
            {sourceStatuses.filter(s => selectedSources.includes(s.name)).map(source => {
              const isRemote = remoteSourceIds.includes(source.name);
              return (
                <div
                  key={source.name}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-2 border ${
                    source.status === 'loading'
                      ? isRemote ? 'bg-violet-500/10 text-violet-400 border-violet-500/20' : 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                      : source.status === 'success'
                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                      : source.status === 'error'
                      ? 'bg-red-500/10 text-red-400 border-red-500/20'
                      : 'bg-zinc-800/50 text-zinc-500 border-zinc-700/50'
                  }`}
                >
                  {source.status === 'loading' && <Spinner small />}
                  {source.status === 'success' && <span>✓</span>}
                  {source.status === 'error' && <span>✕</span>}
                  {source.displayName}
                  {source.count > 0 && <span className="text-zinc-500">({source.count})</span>}
                </div>
              );
            })}
          </div>
        )}

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 text-sm">
            {error}
          </div>
        )}

        {/* Empty State */}
        {filteredOpportunities.length === 0 && !isSearching && (
          <div className="text-center py-16 px-4">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500/10 to-violet-500/10 border border-zinc-700/50 mb-6">
              <svg className="w-8 h-8 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">Multi-Source Job Aggregation</h2>
            <p className="text-zinc-400 mb-4 max-w-lg mx-auto leading-relaxed">
              Real-time search across 12 curated platforms. Advanced filtering for remote positions and local area opportunities.
            </p>
            <div className="flex items-center justify-center gap-6 mb-10 text-sm text-zinc-500">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-violet-500"></div>
                <span>9 Remote Sources</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                <span>3 Local Sources</span>
              </div>
            </div>
            <div className="flex flex-wrap justify-center gap-2 max-w-2xl mx-auto">
              {['developer', 'nursing', 'retail', 'warehouse', 'customer service', 'writing', 'data analyst', 'project manager'].map(term => (
                <button
                  key={term}
                  onClick={() => { setQuery(term); handleSearch(term); }}
                  className="px-4 py-2 rounded-lg bg-zinc-800/50 border border-zinc-700/50 text-zinc-400 hover:text-white hover:border-emerald-500/50 hover:bg-zinc-800 transition-all text-sm font-medium"
                >
                  {term}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Results */}
        {filteredOpportunities.length > 0 && (
          <div className="space-y-3">
            {filteredOpportunities.map((opp, idx) => (
              <OpportunityCard key={opp.id} opportunity={opp} index={idx} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

function OpportunityCard({ opportunity, index }: { opportunity: Opportunity; index: number }) {
  const categoryInfo = CATEGORIES.find(c => c.id === opportunity.category);
  const isLocal = ['linkedin', 'craigslist', 'talent'].includes(opportunity.source.toLowerCase());

  return (
    <div
      className="card card-hover p-4 sm:p-5 animate-fadeIn"
      style={{ animationDelay: `${Math.min(index * 30, 300)}ms` }}
    >
      <div className="flex items-start gap-3 sm:gap-4">
        <div className="flex-1 min-w-0">
          {/* Tags */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 mb-2 sm:mb-3">
            <span className={`tag text-xs ${isLocal ? 'bg-amber-500/15 text-amber-400 border-amber-500/20' : 'tag-source'}`}>
              {opportunity.source}
            </span>
            {categoryInfo && (
              <span className="tag tag-category text-xs">
                {categoryInfo.icon} {categoryInfo.label}
              </span>
            )}
            {opportunity.fastPay && (
              <span className="tag tag-fastpay text-xs">
                <svg className="w-3 h-3 mr-1" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z" clipRule="evenodd" />
                </svg>
                Fast Pay
              </span>
            )}
            {isLocal && (
              <span className="tag bg-emerald-500/15 text-emerald-400 border-emerald-500/20 text-xs">
                Local
              </span>
            )}
          </div>

          {/* Title */}
          <h3 className="text-sm sm:text-base font-semibold text-white mb-1.5 sm:mb-2 leading-snug">
            <a
              href={opportunity.link}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-emerald-400 transition-colors"
            >
              {opportunity.title}
            </a>
          </h3>

          {/* Description */}
          <p className="text-xs sm:text-sm text-zinc-400 line-clamp-2 mb-2 sm:mb-3 leading-relaxed">
            {opportunity.description}
          </p>

          {/* Meta */}
          <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs sm:text-sm">
            {opportunity.pay && (
              <span className="text-emerald-400 font-semibold">{opportunity.pay}</span>
            )}
            {opportunity.postedAt && (
              <span className="text-zinc-500">{opportunity.postedAt}</span>
            )}
          </div>

          {/* Tags */}
          {opportunity.tags.length > 0 && (
            <div className="mt-2 sm:mt-3 flex flex-wrap gap-1.5">
              {opportunity.tags.slice(0, 4).map(tag => (
                <span key={tag} className="tag tag-skill text-xs">{tag}</span>
              ))}
            </div>
          )}
        </div>

        {/* Action */}
        <a
          href={opportunity.link}
          target="_blank"
          rel="noopener noreferrer"
          className="flex-shrink-0 w-9 h-9 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl bg-zinc-800 border border-zinc-700 flex items-center justify-center text-zinc-400 hover:text-emerald-400 hover:border-emerald-500/50 transition-all"
        >
          <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
          </svg>
        </a>
      </div>
    </div>
  );
}

function Spinner({ small }: { small?: boolean }) {
  return (
    <svg className={`animate-spin ${small ? 'w-3 h-3' : 'w-5 h-5'}`} viewBox="0 0 24 24" fill="none">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
  );
}

export default App;
