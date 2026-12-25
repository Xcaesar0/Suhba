import { SecretHitlerTopBar } from '../../components/secret-hitler';
import {
  SH_BG_IMAGES,
  SH_ICONS,
  SH_MEDALLIONS,
  SH_STAMPS,
} from '../../lib/secretHitlerAssets';

export type ShExecutivePowerPhase =
  | 'power_peek'
  | 'power_investigate'
  | 'power_special_election'
  | 'power_execution';

export function isShExecutivePowerPhase(
  phase: string,
): phase is ShExecutivePowerPhase {
  return (
    phase === 'power_peek' ||
    phase === 'power_investigate' ||
    phase === 'power_special_election' ||
    phase === 'power_execution'
  );
}

export function getShPowerMeta(powerPhase: ShExecutivePowerPhase): {
  title: string;
  description: string;
} {
  switch (powerPhase) {
    case 'power_peek':
      return {
        title: 'معاينة السياسات',
        description:
          'يمكنك الاطلاع سراً على أول 3 قوانين في رزمة السحب. تأكد أن لا أحد ينظر إلى شاشتك قبل المتابعة.',
      };
    case 'power_investigate':
      return {
        title: 'تحقيق الهوية',
        description: 'اختر لاعباً لمعرفة انتمائه الحزبي سراً',
      };
    case 'power_special_election':
      return {
        title: 'انتخاب خاص',
        description: 'اختر الرئيس القادم بشكل استثنائي',
      };
    case 'power_execution':
      return {
        title: 'الإعدام',
        description: 'اختر لاعباً لإقصائه نهائياً من المجلس',
      };
  }
}

export interface SecretHitlerPowerGuardProps {
  powerPhase: ShExecutivePowerPhase;
  soundEnabled: boolean;
  busy?: boolean;
  onToggleSound: () => void;
  onOpenMenu: () => void;
  onActivate: () => void;
}

export function SecretHitlerPowerGuard({
  powerPhase,
  soundEnabled,
  busy = false,
  onToggleSound,
  onOpenMenu,
  onActivate,
}: SecretHitlerPowerGuardProps) {
  const meta = getShPowerMeta(powerPhase);

  return (
    <div className="sh-root" dir="rtl">
      <div className="sh-bg" aria-hidden="true">
        <img
          src={SH_BG_IMAGES.woodDesk}
          alt=""
          className="sh-bg__img"
          draggable={false}
        />
        <div className="sh-power-guard-vignette" />
      </div>

      <div className="sh-screen">
        <SecretHitlerTopBar
          phaseLabel="صلاحية رئاسية"
          soundEnabled={soundEnabled}
          onToggleSound={onToggleSound}
          onOpenMenu={onOpenMenu}
        />

        <main className="sh-power-guard sh-zone">
          <section className="sh-power-guard-card sh-rim" aria-live="polite">
            <div className="sh-power-guard-card__inner sh-rim" aria-hidden="true" />

            <img
              src={SH_STAMPS.topSecret}
              alt=""
              aria-hidden="true"
              className="sh-power-guard__stamp"
              draggable={false}
            />

            <div className="sh-power-medallion-wrap" aria-hidden="true">
              <div className="sh-power-medallion-glow" />
              <div className="sh-power-medallion sh-rim">
                <img
                  src={SH_MEDALLIONS.crestCouncil}
                  alt=""
                  className="sh-power-medallion__crest"
                  draggable={false}
                />
                <div className="sh-power-medallion__badge sh-rim">
                  <img
                    src={SH_ICONS.eye}
                    alt=""
                    className="sh-power-medallion__icon"
                    width={22}
                    height={22}
                    draggable={false}
                  />
                </div>
              </div>
            </div>

            <span className="sh-power-eyebrow">تم تفعيل صلاحية خاصة</span>

            <h1 className="sh-power-guard__title">
              حصلت على صلاحية:
              <br />
              {meta.title}
            </h1>

            <div className="sh-power-guard__divider" aria-hidden="true" />

            <p className="sh-power-guard__desc">{meta.description}</p>
          </section>
        </main>

        <footer className="sh-power-guard__dock sh-zone">
          <button
            type="button"
            className="sh-btn-power-cta sh-rim"
            disabled={busy}
            onClick={onActivate}
          >
            <img
              src={SH_ICONS.eye}
              alt=""
              aria-hidden="true"
              className="sh-btn-power-cta__icon"
              width={18}
              height={18}
              draggable={false}
            />
            <span>{busy ? 'جارٍ التفعيل...' : 'استخدم الصلاحية الآن'}</span>
          </button>

          <p className="sh-power-guard__quiet">
            لن يُكشف أي شيء حتى تضغط على الزر
          </p>
        </footer>
      </div>
    </div>
  );
}
