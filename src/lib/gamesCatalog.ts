export type GameCategory =
  | 'الكل'
  | 'خداع واستنتاج'
  | 'أوراق'
  | 'تحديات'
  | 'كلاسيكية'

export interface SuhbaGameDef {
  id: 'hitler' | 'coup' | 'mafia' | 'spy' | 'password' | 'who_am_i'
  titleAr: string
  titleEn: string
  playersLabel: string
  maxPlayers: number
  category: Exclude<GameCategory, 'الكل'>
  active: boolean
  accent: 'crimson' | 'gold' | 'emerald'
  tagline: string
  rulesSummary: string[]
}

export const GAME_CATEGORIES: GameCategory[] = [
  'الكل',
  'خداع واستنتاج',
  'أوراق',
  'تحديات',
  'كلاسيكية',
]

export const SUHBA_GAMES: SuhbaGameDef[] = [
  {
    id: 'hitler',
    titleAr: 'هتلر السري',
    titleEn: 'Secret Hitler',
    playersLabel: '5 - 10 لاعبين',
    maxPlayers: 10,
    category: 'خداع واستنتاج',
    active: true,
    accent: 'crimson',
    tagline: 'تحالفات خفية وتصويت مصيري لكشف الفاشيين قبل فوات الأوان.',
    rulesSummary: [
      'ينقسم اللاعبون سراً إلى ليبراليين وفاشيين بقيادة هتلر.',
      'في كل جولة يرشح الرئيس مستشاراً ويصوّت الجميع على الحكومة.',
      'يفوز الليبراليون بتمرير 5 قوانين ليبرالية أو تصفية هتلر، ويفوز الفاشيون بـ 6 قوانين فاشية أو انتخاب هتلر مستشاراً بعد القانون الثالث.',
    ],
  },
  {
    id: 'coup',
    titleAr: 'انقلاب',
    titleEn: 'Coup',
    playersLabel: '2 - 8 لاعبين',
    maxPlayers: 8,
    category: 'أوراق',
    active: true,
    accent: 'gold',
    tagline: 'خداع، تحدٍ، ونفوذ سياسي — كذّب بذكاء واحمِ أوراقك حتى النهاية.',
    rulesSummary: [
      'يبدأ كل لاعب بورقتين سريتين وعملتين في رصيده.',
      'يمكنك ادّعاء أي شخصية لتنفيذ قدرتها، وللآخرين حق التحدي أو الصد.',
      'من يخسر كلتا ورقتيه يخرج من الجولة، وآخر لاعب صامد يفوز.',
    ],
  },
  {
    id: 'mafia',
    titleAr: 'مافيا',
    titleEn: 'Mafia',
    playersLabel: '6 - 24 لاعب',
    maxPlayers: 24,
    category: 'خداع واستنتاج',
    active: false,
    accent: 'crimson',
    tagline: 'ليل غامض ونقاشات نهارية حادة للقبض على المافيا.',
    rulesSummary: [],
  },
  {
    id: 'spy',
    titleAr: 'الجاسوس',
    titleEn: 'Spyfall',
    playersLabel: '3 - 10 لاعبين',
    maxPlayers: 10,
    category: 'تحديات',
    active: false,
    accent: 'emerald',
    tagline: 'أسئلة ذكية تكشف الجاسوس دون فضح المكان السري.',
    rulesSummary: [],
  },
  {
    id: 'password',
    titleAr: 'كلمة السر',
    titleEn: 'Password',
    playersLabel: '4 - 12 لاعب',
    maxPlayers: 12,
    category: 'كلاسيكية',
    active: false,
    accent: 'gold',
    tagline: 'تلميح من كلمة واحدة يقود فريقك لاكتشاف الكلمة السرية.',
    rulesSummary: [],
  },
  {
    id: 'who_am_i',
    titleAr: 'من أنا',
    titleEn: 'Who Am I',
    playersLabel: '2 - 12 لاعب',
    maxPlayers: 12,
    category: 'كلاسيكية',
    active: false,
    accent: 'emerald',
    tagline: 'أسئلة سريعة بنعم أو لا لتخمين الشخصية المكتوبة لك.',
    rulesSummary: [],
  },
]

export function getArabicGameName(gameType: string | null | undefined): string {
  if (!gameType) return 'لا يوجد بعد'
  const found = SUHBA_GAMES.find((g) => g.id === gameType)
  return found ? found.titleAr : gameType
}
