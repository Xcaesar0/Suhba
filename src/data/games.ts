import mafiaIcon from '../assets/icons/game-mafia.svg';
import coupIcon from '../assets/icons/game-coup.svg';
import hitlerIcon from '../assets/icons/game-hitler.svg';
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
    id: 'secret-hitler',
    title: 'هتلر السري',
    subtitle: '5–10 لاعبين',
    meta: 'خداع وتخفي',
    category: 'bluff',
    status: 'coming_soon',
    icon: hitlerIcon,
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
