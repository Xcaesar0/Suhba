import { BottomNav, type BottomNavTab } from '../components/BottomNav';
import coinIcon from '../assets/icons/coin.svg';
import shopBagIcon from '../assets/icons/shop-bag.svg';

export interface ShopProps {
  onBackToPlay: () => void;
  onNavigateTab: (tab: BottomNavTab) => void;
}

export function Shop({ onBackToPlay, onNavigateTab }: ShopProps) {
  return (
    <div className="tab-shell" dir="rtl">
      <div className="tab-page shop-page">
        {/* Header */}
        <header className="tab-header shop-header">
          <h1 className="tab-header__title">المتجر</h1>

          <div className="home-coin-pill" aria-label="الرصيد 0">
            <span className="home-coin-wrap" aria-hidden="true">
              <img src={coinIcon} alt="" className="home-coin-img" />
            </span>
            <span className="home-coin-value">0</span>
          </div>
        </header>

        {/* Coming Soon Empty State (Figma 51:294) */}
        <main className="shop-content">
          <div className="shop-hero">
            <span className="shop-ambient-glow" aria-hidden="true" />

            <div className="shop-icon-badge rim-emerald" aria-hidden="true">
              <img src={shopBagIcon} alt="" width={36} height={36} />
            </div>

            <span className="shop-soon-pill rim-emerald">قريباً</span>

            <h2 className="shop-title">المتجر قريباً</h2>
            <p className="shop-subtitle">
              مظاهر، إطارات، وحزم كلمات مخصصة لجلساتكم قادمة في التحديثات القادمة.
            </p>

            <button
              type="button"
              className="shop-back-btn rim-button"
              onClick={onBackToPlay}
            >
              العودة إلى اللعب
            </button>
          </div>
        </main>
      </div>

      <BottomNav
        activeTab="shop"
        onTabChange={onNavigateTab}
        showHomeIndicator={false}
      />
    </div>
  );
}

export default Shop;
