export interface DebugBotProfile {
  id: string
  nickname: string
  tag: string
  avatar_id: string
  level: number
  isBot: true
}

export const DEBUG_BOTS: DebugBotProfile[] = [
  {
    id: 'bot-1',
    nickname: 'سارة',
    tag: '#BOT-1001',
    avatar_id: 'default',
    level: 4,
    isBot: true,
  },
  {
    id: 'bot-2',
    nickname: 'خالد',
    tag: '#BOT-1002',
    avatar_id: 'default',
    level: 3,
    isBot: true,
  },
  {
    id: 'bot-3',
    nickname: 'فيصل',
    tag: '#BOT-1003',
    avatar_id: 'default',
    level: 5,
    isBot: true,
  },
  {
    id: 'bot-4',
    nickname: 'نورة',
    tag: '#BOT-1004',
    avatar_id: 'default',
    level: 2,
    isBot: true,
  },
  {
    id: 'bot-5',
    nickname: 'ليلى',
    tag: '#BOT-1005',
    avatar_id: 'default',
    level: 6,
    isBot: true,
  },
  {
    id: 'bot-6',
    nickname: 'راشد',
    tag: '#BOT-1006',
    avatar_id: 'default',
    level: 3,
    isBot: true,
  },
  {
    id: 'bot-7',
    nickname: 'مها',
    tag: '#BOT-1007',
    avatar_id: 'default',
    level: 4,
    isBot: true,
  },
]
