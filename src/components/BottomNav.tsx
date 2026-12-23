import { playCue } from '../lib/feedback';
import playActiveIcon from '../assets/icons/play-active.svg';
import playInactiveIcon from '../assets/icons/play-inactive.svg';
import gamesActiveIcon from '../assets/icons/games-active.svg';
import gamesInactiveIcon from '../assets/icons/games-inactive.svg';
import shopActiveIcon from '../assets/icons/shop-active.svg';
import shopInactiveIcon from '../assets/icons/shop-inactive.svg';
import profileActiveIcon from '../assets/icons/profile-active.svg';
import profileInactiveIcon from '../assets/icons/profile-inactive.svg';

export type BottomNavTab = 'play' | 'games' | 'shop' | 'profile';

export interface BottomNavProps {
  activeTab: BottomNavTab;
  onTabChange?: (tab: BottomNavTab) => void;
  /** Render fixed to the bottom of the viewport (default true). Set false for stacked previews. */
  fixed?: boolean;
  /** Show the iOS home indicator pill matching the Figma component frame (default false). */
  showHomeIndicator?: boolean;
  className?: string;
}

interface TabConfig {
  id: BottomNavTab;
  label: string;
  activeIcon: string;
  inactiveIcon: string;
  badge?: string;
}

const TABS: TabConfig[] = [
  {
    id: 'play',
    label: 'اللعب',
    activeIcon: playActiveIcon,
    inactiveIcon: playInactiveIcon,
  },
  {
    id: 'games',
    label: 'الألعاب',
    activeIcon: gamesActiveIcon,
    inactiveIcon: gamesInactiveIcon,
  },
  {
    id: 'shop',
    label: 'المتجر',
    activeIcon: shopActiveIcon,
    inactiveIcon: shopInactiveIcon,
    badge: 'قريباً',
  },
  {
    id: 'profile',
    label: 'حسابي',
    activeIcon: profileActiveIcon,
    inactiveIcon: profileInactiveIcon,
  },
];

export function BottomNav({
  activeTab,
  onTabChange,
  fixed = true,
  showHomeIndicator = false,
  className = '',
}: BottomNavProps) {
  const navClasses = ['suhba-nav', fixed ? 'suhba-nav--fixed' : '', className]
    .filter(Boolean)
    .join(' ');

  return (
    <nav className={navClasses} aria-label="التنقل الرئيسي">
      <div className="suhba-nav__inner">
        {TABS.map((tab) => {
          const isActive = tab.id === activeTab;
          return (
            <button
              key={tab.id}
              type="button"
              className="suhba-nav__tab"
              aria-current={isActive ? 'page' : undefined}
              onClick={() => {
                if (!isActive) playCue('tap');
                onTabChange?.(tab.id);
              }}
            >
              <span className="suhba-nav__pill-wrap">
                <span
                  className={`suhba-nav__pill ${isActive ? 'suhba-nav__pill--active' : ''}`}
                >
                  <img
                    src={isActive ? tab.activeIcon : tab.inactiveIcon}
                    alt=""
                    width={24}
                    height={24}
                    aria-hidden="true"
                    className="suhba-nav__icon"
                  />
                </span>
                {tab.badge && (
                  <span
                    className={`suhba-nav__badge ${isActive ? 'suhba-nav__badge--active' : ''}`}
                  >
                    {tab.badge}
                  </span>
                )}
              </span>
              <span
                className={`suhba-nav__label ${isActive ? 'suhba-nav__label--active' : ''}`}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
      {showHomeIndicator && (
        <span className="suhba-nav__home-indicator" aria-hidden="true" />
      )}
    </nav>
  );
}

export default BottomNav;
