import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FEATURED_COUP_GAME,
  FEATURED_SPY_GAME,
  GAME_CATEGORIES,
  type GameCategoryId,
} from '../data/games';
import searchIcon from '../assets/icons/search.svg';
import closeAuthIcon from '../assets/icons/close-auth.svg';
import chevronLeftBrownIcon from '../assets/icons/chevron-left-brown.svg';
import chevronLeftForestIcon from '../assets/icons/chevron-left-forest.svg';
import gamepadMutedIcon from '../assets/icons/gamepad-muted.svg';
import hubCoupIcon from '../assets/images/hub-coup-icon.webp';
import hubSpyIcon from '../assets/images/hub-spy-icon.webp';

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

  const showSpyCard = useMemo(
    () =>
      matchesFilter(
        FEATURED_SPY_GAME.title,
        FEATURED_SPY_GAME.subtitle,
        `${FEATURED_SPY_GAME.meta} خداع واستنتاج`,
        FEATURED_SPY_GAME.category,
      ),
    [selectedCategory, normalizedQuery],
  );

  const showCoupCard = useMemo(
    () =>
      matchesFilter(
        FEATURED_COUP_GAME.title,
        FEATURED_COUP_GAME.subtitle,
        `${FEATURED_COUP_GAME.meta} خداع واستراتيجية`,
        FEATURED_COUP_GAME.category,
      ),
    [selectedCategory, normalizedQuery],
  );

  const hasResults = showSpyCard || showCoupCard;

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
        {/* Sticky Discovery Header (Figma 35:171) */}
        <header className="games-sticky-top">
          <div className="games-header">
            <div className="games-title-group">
              <h1 className="games-title">الألعاب</h1>
              <p className="games-subtitle">اختر لعبة واقرأ قوانينها</p>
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

          {/* Horizontal Category Filter Chips (Figma 292:338) */}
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

        {/* Scrollable Content — 2 Live Vertical Cards (Figma 290:332) */}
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
              <div className="games-showcase">
                {showSpyCard && (
                  <article
                    className="games-hub-card games-hub-card--spy"
                    onClick={() => onOpenGuide(FEATURED_SPY_GAME.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenGuide(FEATURED_SPY_GAME.id);
                      }
                    }}
                  >
                    <p className="games-hub-card__count">
                      <span dir="ltr">3+</span> لاعبين
                    </p>

                    <div className="games-hub-card__art-slot" aria-hidden="true">
                      <div className="games-hub-card__icon-box games-hub-card__icon-box--spy">
                        <img
                          src={hubSpyIcon}
                          alt=""
                          className="games-hub-card__icon-img games-hub-card__icon-img--spy"
                        />
                      </div>
                    </div>

                    <div className="games-hub-card__footer">
                      <h2 className="games-hub-card__title">{FEATURED_SPY_GAME.title}</h2>
                      <span className="games-hub-card__pill games-hub-card__pill--spy">
                        خداع واستنتاج
                      </span>
                      <div className="games-hub-card__btn-slot">
                        <button
                          type="button"
                          className="games-hub-card__cta games-hub-card__cta--spy"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenGuide(FEATURED_SPY_GAME.id);
                          }}
                        >
                          <span>اقرأ القواعد</span>
                          <img
                            src={chevronLeftForestIcon}
                            alt=""
                            width={10}
                            height={10}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    <span className="games-hub-card__inner-sheen" aria-hidden="true" />
                  </article>
                )}

                {showCoupCard && (
                  <article
                    className="games-hub-card games-hub-card--coup"
                    onClick={() => onOpenGuide(FEATURED_COUP_GAME.id)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onOpenGuide(FEATURED_COUP_GAME.id);
                      }
                    }}
                  >
                    <p className="games-hub-card__count">
                      <span dir="ltr">2–10</span> لاعبين
                    </p>

                    <div className="games-hub-card__art-slot" aria-hidden="true">
                      <div className="games-hub-card__icon-box games-hub-card__icon-box--coup">
                        <img
                          src={hubCoupIcon}
                          alt=""
                          className="games-hub-card__icon-img games-hub-card__icon-img--coup"
                        />
                      </div>
                    </div>

                    <div className="games-hub-card__footer">
                      <h2 className="games-hub-card__title">{FEATURED_COUP_GAME.title}</h2>
                      <span className="games-hub-card__pill games-hub-card__pill--coup">
                        خداع واستراتيجية
                      </span>
                      <div className="games-hub-card__btn-slot">
                        <button
                          type="button"
                          className="games-hub-card__cta games-hub-card__cta--coup"
                          onClick={(e) => {
                            e.stopPropagation();
                            onOpenGuide(FEATURED_COUP_GAME.id);
                          }}
                        >
                          <span>اقرأ القواعد</span>
                          <img
                            src={chevronLeftBrownIcon}
                            alt=""
                            width={10}
                            height={10}
                            aria-hidden="true"
                          />
                        </button>
                      </div>
                    </div>

                    <span className="games-hub-card__inner-sheen" aria-hidden="true" />
                  </article>
                )}
              </div>

              {/* Note / More Games Coming Soon (Figma 292:356) */}
              <div className="games-more-note" aria-live="polite">
                <img
                  src={gamepadMutedIcon}
                  alt=""
                  width={24}
                  height={24}
                  aria-hidden="true"
                />
                <p className="games-more-note__title">المزيد من الألعاب قادمة قريباً</p>
                <p className="games-more-note__subtitle">نجهّز لكم ألعاباً جديدة</p>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default Games;
