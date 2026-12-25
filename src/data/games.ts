import mafiaIcon from '../assets/icons/game-mafia.svg';
import coupIcon from '../assets/icons/game-coup.svg';
import mindsIcon from '../assets/icons/game-minds.svg';
import passwordIcon from '../assets/icons/game-password.svg';
import whoamiIcon from '../assets/icons/game-whoami.svg';
import moviesIcon from '../assets/icons/game-movies.svg';
import feudIcon from '../assets/icons/game-feud.svg';

export type GameCategoryId =
  | 'all'
  | 'bluff'
  | 'words'
  | 'acting'
  | 'teams';

export interface GameCategory {
  id: GameCategoryId;
  label: string;
}

export interface GameCatalogItem {
  id: string;
  title: string;
  subtitle: string;
  meta: string;
  category: Exclude<GameCategoryId, 'all'>;
  status: 'live' | 'coming_soon';
  icon?: string;
  guideRoute?: string;
}

export interface CoupRoleRow {
  role: string;
  action: string;
  block: string;
  actionMuted?: boolean;
  blockMuted?: boolean;
}

export interface GuidebookStep {
  numeral: string;
  title: string;
  description: string;
  note?: string;
}

export const GAME_CATEGORIES: GameCategory[] = [
  { id: 'all', label: 'الكل' },
  { id: 'bluff', label: 'خداع وتخفي' },
  { id: 'words', label: 'كلمات وتلميح' },
  { id: 'acting', label: 'تمثيل وسرعة' },
  { id: 'teams', label: 'عائلة وفرق' },
];

export const FEATURED_SPY_GAME: GameCatalogItem = {
  id: 'spy',
  title: 'الجاسوس',
  subtitle: 'اكتشف الجاسوس بينكم قبل أن يخمن الكلمة',
  meta: '3+ لاعبين • حضوري • خداع وتخفي',
  category: 'bluff',
  status: 'live',
};

export const FEATURED_COUP_GAME: GameCatalogItem = {
  id: 'coup',
  title: 'الانقلاب',
  subtitle: 'اخدع منافسيك واحتفظ بنفوذك حتى النهاية',
  meta: '2–10 لاعبين • خداع واستراتيجية',
  category: 'bluff',
  status: 'live',
  icon: coupIcon,
  guideRoute: '/games/coup',
};

export const FEATURED_SECRET_HITLER_GAME: GameCatalogItem = {
  id: 'secret-hitler',
  title: 'هتلر السري',
  subtitle: 'اكشف المتآمرين قبل سقوط الجمهورية',
  meta: '5–10 لاعبين • خداع واستنتاج',
  category: 'bluff',
  status: 'live',
  guideRoute: '/games/secret-hitler',
};

export const UPCOMING_GAMES: GameCatalogItem[] = [
  {
    id: 'mafia',
    title: 'مافيا',
    subtitle: '6–16 لاعباً',
    meta: 'خداع وتخفي',
    category: 'bluff',
    status: 'coming_soon',
    icon: mafiaIcon,
  },
  {
    id: 'minds-match',
    title: 'تطابق العقول',
    subtitle: 'كلمات وتلميح',
    meta: 'كلمات وتلميح',
    category: 'words',
    status: 'coming_soon',
    icon: mindsIcon,
  },
  {
    id: 'password',
    title: 'كلمة السر',
    subtitle: 'فرق',
    meta: 'كلمات وتلميح',
    category: 'words',
    status: 'coming_soon',
    icon: passwordIcon,
  },
  {
    id: 'whoami',
    title: 'من أنا؟',
    subtitle: 'تخمين',
    meta: 'كلمات وتلميح',
    category: 'words',
    status: 'coming_soon',
    icon: whoamiIcon,
  },
  {
    id: 'movies',
    title: 'الأفلام والمسلسلات والأنمي',
    subtitle: 'تمثيل',
    meta: 'تمثيل وسرعة',
    category: 'acting',
    status: 'coming_soon',
    icon: moviesIcon,
  },
  {
    id: 'family-feud',
    title: 'فاميلي فيود',
    subtitle: 'عائلة وفرق',
    meta: 'عائلة وفرق',
    category: 'teams',
    status: 'coming_soon',
    icon: feudIcon,
  },
];

export const ALL_GAMES: GameCatalogItem[] = [
  FEATURED_SPY_GAME,
  FEATURED_COUP_GAME,
  FEATURED_SECRET_HITLER_GAME,
  ...UPCOMING_GAMES,
];

export const SPY_GUIDEBOOK = {
  title: 'الجاسوس',
  headerTitle: 'قواعد الجاسوس',
  meta: '3+ لاعبين • حضوري • بدون مؤقت',
  steps: [
    {
      numeral: '١',
      title: 'الفكرة',
      description:
        'يوزّع التطبيق كلمة سرية على الجميع ما عدا الجاسوس الذي يعرف التصنيف فقط.',
    },
    {
      numeral: '٢',
      title: 'اكشف دورك',
      description: 'اسحب الستارة للأعلى لكشف دورك، ثم أخفِ شاشتك.',
    },
    {
      numeral: '٣',
      title: 'جولات الأسئلة',
      description:
        'يختار التطبيق السائل في كل دور. عند الانتهاء يضغط «انتهيت» (وللمضيف زر «التالي» في أي وقت).',
    },
    {
      numeral: '٤',
      title: 'التصويت والتخمين',
      description:
        'صوّتوا لكشف الجاسوس؛ وإذا انكشف يخمّن الكلمة شفهياً ويحكم المضيف.',
      note: 'التعادل يعيد التصويت بين المتعادلين فقط.',
    },
  ] satisfies GuidebookStep[],
  proTip: 'تلميح: أنت الجاسوس؟ ركّز في أجوبة الباقين لتكتشف الكلمة.',
};

export const COUP_GUIDEBOOK = {
  title: 'الانقلاب',
  headerTitle: 'قواعد الانقلاب',
  playerRange: '2–10',
  playerRangeLabel: 'لاعبين',
  metaTail: 'خداع واستراتيجية  •  آخر صامد يفوز',
  steps: [
    {
      numeral: '1',
      title: '1. الفكرة',
      description:
        'يبدأ كل لاعب بورقتين سريتين وعملتين — آخر لاعب يحتفظ بورقة يفوز.',
    },
    {
      numeral: '2',
      title: '2. الأفعال',
      description:
        'في دورك اختر فعلاً عاماً (دخل +1، مساعدة +2، انقلاب -7) أو ادّعِ أي شخصية حتى لو لم تكن معك.',
    },
    {
      numeral: '3',
      title: '3. التحدي والصد',
      description:
        'يمكن لأي لاعب تحدي ادّعائك — إن كذبت تخسر ورقة، وإن صدقت تستبدل ورقتك ويخسر المتحدي ورقة.',
    },
    {
      numeral: '4',
      title: '4. الانقلاب الإجباري',
      description:
        'إذا بدأت دورك بـ 10 عملات أو أكثر يجب عليك تنفيذ انقلاب (-7).',
    },
  ] satisfies GuidebookStep[],
  rolesTitle: 'الشخصيات الخمس',
  startingCoinsNote: 'يبدأ الكل بـ 2',
  roles: [
    { role: 'الدوق', action: '+3 عملات', block: 'يصد المساعدة' },
    { role: 'القاتل', action: '-3 لاغتيال خصم', block: '—', blockMuted: true },
    { role: 'كابتن', action: 'سرقة +2', block: 'يصد السرقة' },
    { role: 'السفير', action: 'تبادل الأوراق', block: 'يصد السرقة' },
    { role: 'الكونتيسة', action: '—', block: 'تصد الاغتيال', actionMuted: true },
  ] satisfies CoupRoleRow[],
};

export type SecretHitlerTimerOption = null | 30 | 45 | 60;

export interface NarratorVoicePack {
  id: string;
  label: string;
  available: boolean;
}

/** Extensible voice pack registry so Shop voice packs plug in without schema changes. */
export const NARRATOR_VOICE_PACKS: readonly NarratorVoicePack[] = [
  { id: 'default', label: 'الراوي الافتراضي', available: true },
] as const;

export const SECRET_HITLER_TIMER_OPTIONS: readonly SecretHitlerTimerOption[] = [
  null,
  30,
  45,
  60,
] as const;

export function formatSecretHitlerTimerLabel(timerSeconds?: SecretHitlerTimerOption): string {
  if (timerSeconds === 30 || timerSeconds === 45 || timerSeconds === 60) {
    return `${timerSeconds} ثانية`;
  }
  return 'بدون مؤقت';
}

export function getNarratorVoicePackLabel(packId?: string | null): string {
  const found = NARRATOR_VOICE_PACKS.find((p) => p.id === packId);
  return found ? found.label : 'الراوي الافتراضي';
}

export interface SecretHitlerGuideRole {
  name: string;
  team: 'liberal' | 'fascist' | 'leader';
  description: string;
}

export const SECRET_HITLER_GUIDEBOOK = {
  title: 'هتلر السري',
  headerTitle: 'قواعد هتلر السري',
  playerRange: '5–10',
  playerRangeLabel: 'لاعبين',
  metaTail: 'خداع واستنتاج • جلسة سرّية',
  objectiveTitle: 'اكشف المتآمرين قبل إقرار 6 قوانين فاشية أو صعود الزعيم السري.',
  objectiveBody:
    'ينقسم اللاعبون سراً إلى فريق الليبراليين (الأغلبية) وفريق الفاشيين مع الزعيم السري.',
  steps: [
    {
      numeral: '1',
      title: 'كشف الدور السري',
      description:
        'يفتح كل لاعب ظرفه السري لمعرفة فريقه. الفاشيون يعرفون بعضهم والزعيم السري، بينما الليبراليون والزعيم السري (في 7–10 لاعبين) لا يعرفون أحداً.',
    },
    {
      numeral: '2',
      title: 'ترشيح الحكومة والتصويت',
      description:
        'يرشّح الرئيس مستشاراً، ثم يصوّت الجميع سراً بـ «نعم، موافق» أو «لا، أرفض» قبل كشف النتائج معاً.',
    },
    {
      numeral: '3',
      title: 'الجلسة التشريعية',
      description:
        'عند اعتماد الحكومة يسحب الرئيس 3 قوانين ويستبعد واحداً، ثم يمرّر 2 للمستشار ليختار قانوناً واحداً ويُقرّ.',
    },
    {
      numeral: '4',
      title: 'الصلاحيات التنفيذية والفوز',
      description:
        'بعض القوانين الفاشية تمنح الرئيس صلاحيات كالتحقيق أو الإقصاء. يفوز الليبراليون بإقرار 5 قوانين ليبرالية أو إقصاء الزعيم السري، ويفوز الفاشيون بـ 6 قوانين فاشية أو انتخابه مستشاراً بعد القانون الـ 3.',
      note: 'ثلاث حكومات مرفوضة متتالية تُشعل حالة الفوضى.',
    },
  ] satisfies GuidebookStep[],
  rolesTitle: 'الأدوار الثلاثة',
  roles: [
    {
      name: 'ليبرالي',
      team: 'liberal',
      description: 'الأغلبية الصادقة — اكشف الفاشيين وأقرّ 5 قوانين ليبرالية أو أقصِ الزعيم السري.',
    },
    {
      name: 'فاشي',
      team: 'fascist',
      description: 'يعرف حلفاءه والزعيم السري — ظلّل المجلس لتمرير 6 قوانين فاشية أو إيصال الزعيم للمستشارية.',
    },
    {
      name: 'الزعيم السري',
      team: 'leader',
      description: 'احمِ هويتك وتظاهر بالحياد — إذا انتُخبت مستشاراً بعد القانون الفاشي الـ 3 يفوز فريقك فوراً.',
    },
  ] satisfies SecretHitlerGuideRole[],
  proTip:
    'تنبيه الفوضى: عند رفض 3 حكومات متتالية (3/3)، يُسحب القانون الأعلى من الكومة ويُقرّ عشوائياً فوراً!',
};
