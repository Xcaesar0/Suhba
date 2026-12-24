import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FEATURED_COUP_GAME,
  FEATURED_SPY_GAME,
  GAME_CATEGORIES,
  UPCOMING_GAMES,
  type GameCategoryId,
} from '../data/games';
import { COUP_HERO_IMAGE } from '../lib/coupAssets';
import searchIcon from '../assets/icons/search.svg';
import closeAuthIcon from '../assets/icons/close-auth.svg';
import dotLiveIcon from '../assets/icons/dot-live.svg';
import chevronLeftDarkIcon from '../assets/icons/chevron-left-dark.svg';
import spyIllustration from '../assets/images/spy-illustration.png';

export interface GamesProps {
  onOpenGuide: (gameId: string) => void;
}

export function Games({ onOpenGuide }: GamesProps) {
  const [selectedCategory, setSelectedCategory] = useState<GameCategoryId>('all');
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const normalizedQuery = query.trim().toLowerCase();

  const matchesFilter = (title: string, subtitle: string, meta: string, category: string) => {
    const categoryOk = selectedCategory === 'all' || category === selectedCategory;
    if (!categoryOk) return false;
    if (!normalizedQuery) return true;
    return `${title} ${subtitle} ${meta}`.toLowerCase().includes(normalizedQuery);
  };

  const showSpyHero = useMemo(
    () =>
      matchesFilter(
        FEATURED_SPY_GAME.title,
        FEATURED_SPY_GAME.subtitle,
        FEATURED_SPY_GAME.meta,
        FEATURED_SPY_GAME.category,
      ),
    [selectedCategory, normalizedQuery],
  );

  const showCoupHero = useMemo(
    () =>
      matchesFilter(
        FEATURED_COUP_GAME.title,
        FEATURED_COUP_GAME.subtitle,
        FEATURED_COUP_GAME.meta,
        FEATURED_COUP_GAME.category,
      ),
    [selectedCategory, normalizedQuery],
  );

  const filteredUpcoming = useMemo(
    () =>
      UPCOMING_GAMES.filter((g) =>
        matchesFilter(g.title, g.subtitle, g.meta, g.category),
      ),
    [selectedCategory, normalizedQuery],
  );

  const hasResults = showSpyHero || showCoupHero || filteredUpcoming.length > 0;

  useEffect(() => {
    if (!searchOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setQuery('');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [searchOpen]);

  const toggleSearch = () => {
    setSearchOpen((prev) => {
      const next = !prev;
      if (next) {
        setTimeout(() => searchInputRef.current?.focus(), 80);
      } else {
        setQuery('');
      }
      return next;
    });
  };

  return (
    <div className="games-shell" dir="rtl">
      <div className="games-page">
        {/* Sticky Discovery Header */}
        <header className="games-sticky-top">
          <div className="games-header">
            <div className="games-title-group">
              <h1 className="games-title">الألعاب</h1>
              <p className="games-subtitle">تصفح الألعاب وتعرّف على قوانينها</p>
            </div>
            <button
              type="button"
              className={`games-search-btn ${searchOpen ? 'games-search-btn--active' : ''}`}
              onClick={toggleSearch}
              aria-label={searchOpen ? 'إغلاق البحث' : 'ابحث عن لعبة'}
              aria-expanded={searchOpen}
            >
              <img src={searchIcon} alt="" width={18} height={18} aria-hidden="true" />
            </button>
          </div>

          {/* Recessed Search Bar */}
          {searchOpen && (
            <div className="games-search-wrap">
              <div className="games-search-bar">
                <img
                  src={searchIcon}
                  alt=""
                  width={16}
                  height={16}
                  aria-hidden="true"
                  className="games-search-bar__icon"
                />
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="ابحث عن لعبة..."
                  aria-label="ابحث عن لعبة"
                  className="games-search-bar__input"
                />
                {query.length > 0 && (
                  <button
                    type="button"
                    aria-label="مسح البحث"
                    onClick={() => {
                      setQuery('');
                      searchInputRef.current?.focus();
                    }}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      width: 24,
                      height: 24,
                      padding: 0,
                      border: 0,
                      borderRadius: 99,
                      background: 'rgba(255, 255, 255, 0.08)',
                      flexShrink: 0,
                    }}
                  >
                    <img src={closeAuthIcon} alt="" width={11} height={11} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Horizontal Category Filter Chips */}
          <div className="games-chips" role="tablist" aria-label="تصنيفات الألعاب">
            {GAME_CATEGORIES.map((cat) => {
              const isActive = cat.id === selectedCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  className={`games-chip ${isActive ? 'games-chip--active' : ''}`}
                  onClick={() => setSelectedCategory(cat.id)}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* Scrollable Content */}
        <main className="games-content">
          {!hasResults ? (
            <div className="games-empty">
              <p className="games-empty__title">لا توجد نتائج مطابقة</p>
              <p className="games-empty__subtitle">
                جرّب البحث باسم مختلف أو اختر تصنيف «الكل».
              </p>
              <button
                type="button"
                className="games-empty__reset"
                onClick={() => {
                  setQuery('');
                  setSelectedCategory('all');
                }}
              >
                عرض جميع الألعاب
              </button>
            </div>
          ) : (
            <>
              {showSpyHero && (
                <article
                  className="games-hero-card"
                  onClick={() => onOpenGuide(FEATURED_SPY_GAME.id)}
                >
                  <img
                    src={spyIllustration}
                    alt="شخصيات لعبة الجاسوس"
                    className="games-hero-card__art"
                  />
                  <span className="games-hero-card__scrim" aria-hidden="true" />

                  <span className="games-live-badge">
                    <img
                      src={dotLiveIcon}
                      alt=""
                      width={6}
                      height={6}
                      aria-hidden="true"
                    />
                    <span>متاح الآن</span>
                  </span>

                  <div className="games-hero-card__body">
                    <div className="games-hero-card__text">
                      <h2 className="games-hero-card__title">
                        {FEATURED_SPY_GAME.title}
                      </h2>
                      <p className="games-hero-card__subtitle">
                        {FEATURED_SPY_GAME.subtitle}
                      </p>
                      <p className="games-hero-card__meta">
                        {FEATURED_SPY_GAME.meta}
                      </p>
                    </div>

                    <button
                      type="button"
                      className="games-hero-card__cta"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenGuide(FEATURED_SPY_GAME.id);
                      }}
                    >
                      <span>اقرأ القواعد</span>
                      <img
                        src={chevronLeftDarkIcon}
                        alt=""
                        width={16}
                        height={16}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </article>
              )}

              {showCoupHero && (
                <article
                  className="games-hero-card"
                  onClick={() => onOpenGuide(FEATURED_COUP_GAME.id)}
                >
                  <img
                    src={COUP_HERO_IMAGE}
                    alt="شخصيات لعبة الانقلاب"
                    className="games-hero-card__art"
                  />
                  <span className="games-hero-card__scrim" aria-hidden="true" />

                  <span className="games-live-badge">
                    <img
                      src={dotLiveIcon}
                      alt=""
                      width={6}
                      height={6}
                      aria-hidden="true"
                    />
                    <span>متاح الآن</span>
                  </span>

                  <div className="games-hero-card__body">
                    <div className="games-hero-card__text">
                      <h2 className="games-hero-card__title">
                        {FEATURED_COUP_GAME.title}
                      </h2>
                      <p className="games-hero-card__subtitle">
                        {FEATURED_COUP_GAME.subtitle}
                      </p>
                      <p className="games-hero-card__meta">
                        <span dir="ltr">2–10</span> لاعبين • خداع واستراتيجية
                      </p>
                    </div>

                    <button
                      type="button"
                      className="games-hero-card__cta"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenGuide(FEATURED_COUP_GAME.id);
                      }}
                    >
                      <span>اقرأ القواعد</span>
                      <img
                        src={chevronLeftDarkIcon}
                        alt=""
                        width={16}
                        height={16}
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </article>
              )}

              {filteredUpcoming.length > 0 && (
                <section className="games-upcoming" aria-label="ألعاب قريباً">
                  <h2 className="games-section-label">قريباً</h2>
                  <div className="games-grid">
                    {filteredUpcoming.map((game) => (
                      <div key={game.id} className="games-mini-card">
                        {game.icon && (
                          <img
                            src={game.icon}
                            alt=""
                            width={20}
                            height={20}
                            aria-hidden="true"
                            className="games-mini-card__icon"
                          />
                        )}
                        <div className="games-mini-card__text">
                          <h3 className="games-mini-card__title">{game.title}</h3>
                          <p className="games-mini-card__subtitle">
                            {(() => {
                              const match = game.subtitle.match(/^(\d+[–-]\d+)\s+(.*)$/);
                              if (!match) return game.subtitle;
                              return (
                                <>
                                  <span dir="ltr">{match[1]}</span> {match[2]}
                                </>
                              );
                            })()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default Games;
