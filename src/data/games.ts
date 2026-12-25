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
  addedOrder?: number;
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
  addedOrder: 1,
};

export const FEATURED_COUP_GAME: GameCatalogItem = {
  id: 'coup',
  title: 'الانقلاب',
  subtitle: 'اخدع منافسيك واحتفظ بنفوذك حتى النهاية',
  meta: '2–10 لاعبين • خداع واستراتيجية',
  category: 'bluff',
  status: 'live',
  addedOrder: 2,
  icon: coupIcon,
  guideRoute: '/games/coup',
};

export const FEATURED_SECRET_HITLER_GAME: GameCatalogItem = {
  id: 'secret-hitler',
  title: 'هتلر السري',
  subtitle: 'اكشف الفاشيين والزعيم السري',
  meta: '5–10 لاعبين • خداع واستنتاج',
  category: 'bluff',
  status: 'live',
  addedOrder: 3,
  guideRoute: '/games/secret-hitler',
};

export function getLatestAddedGameId(
  games: readonly Pick<GameCatalogItem, 'id' | 'addedOrder' | 'status'>[] = ALL_GAMES,
): string {
  const live = games.filter((g) => g.status === 'live');
  if (live.length === 0) return games[0]?.id ?? 'spy';
  const sorted = [...live].sort((a, b) => (b.addedOrder ?? 0) - (a.addedOrder ?? 0));
  return sorted[0].id;
}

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

export interface NarratorVoicePack {
  id: string;
  label: string;
  available: boolean;
}

/** All 3 unlocked Secret Hitler narrator voice packs (no Shop gating). */
export const NARRATOR_VOICE_PACKS: readonly NarratorVoicePack[] = [
  { id: 'default', label: 'المذيع الرسمي', available: true },
  { id: 'ibnalbald', label: 'ابن البلد', available: true },
  { id: 'original', label: 'الخطاب المزدوج', available: true },
] as const;

export function getNarratorVoicePackLabel(packId?: string | null): string {
  const found = NARRATOR_VOICE_PACKS.find((p) => p.id === packId);
  return found ? found.label : 'المذيع الرسمي';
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
  metaTail: 'خداع واستنتاج • بدون مؤقت',
  objectiveTitle: 'مرّر 5 قوانين ليبرالية أو اكشف الزعيم السري',
  objectiveBody:
    'أو ساعد الفاشيين على السيطرة بتمرير 6 قوانين فاشية أو تعيين الزعيم مستشاراً.',
  steps: [
    {
      numeral: '١',
      title: 'الأدوار السرية',
      description:
        'يتوزع اللاعبون إلى ليبراليين (أغلبية) وفاشيين وزعيم سري واحد.',
    },
    {
      numeral: '٢',
      title: 'انتخاب الحكومة',
      description:
        'يرشّح الرئيس مستشاراً ويصوّت الجميع بـ «نعم، موافق» أو «لا، أرفض».',
    },
    {
      numeral: '٣',
      title: 'الجلسة التشريعية',
      description:
        'يسحب الرئيس 3 أوراق ويستبعد 1، ثم يقرّ المستشار 1 من 2 (مع حق النقض عند 5 قوانين فاشية).',
    },
    {
      numeral: '٤',
      title: 'الصلاحيات والنهاية',
      description:
        'تمنح القوانين الفاشية صلاحيات للرئيس (تحقيق، كشف، انتخاب استثنائي، إعدام) حتى يحسم أحد الفريقين الجولة.',
    },
  ] satisfies GuidebookStep[],
  rolesTitle: 'الأدوار الثلاثة',
  roles: [
    {
      name: 'ليبرالي',
      team: 'liberal',
      description: 'الأغلبية — لا يعرفون هوية الآخرين ويفوزون بـ 5 قوانين ليبرالية',
    },
    {
      name: 'فاشي',
      team: 'fascist',
      description: 'يعرف رفاقه والزعيم السري ويمرّر 6 قوانين فاشية',
    },
    {
      name: 'الزعيم السري',
      team: 'leader',
      description: 'يظهر كمجهول للفاشيين الكبار؛ فوزه بـ 3 قوانين فاشية ثم المستشارية',
    },
  ] satisfies SecretHitlerGuideRole[],
  proTip:
    'تلميح: الفشل المتكرر 3 مرات في التصويت يمرّر قانوناً عشوائياً تلقائياً!',
};
