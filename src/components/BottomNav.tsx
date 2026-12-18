import { Gamepad2, Home, ShoppingBag, User, Users } from 'lucide-react'
import { NavLink } from 'react-router-dom'

const NAV_ITEMS = [
  { to: '/', label: 'الرئيسية', icon: Home, end: true },
  { to: '/games', label: 'الألعاب', icon: Gamepad2, end: false },
  { to: '/friends', label: 'الأصدقاء', icon: Users, end: false },
  { to: '/shop', label: 'المتجر', icon: ShoppingBag, end: false },
  { to: '/profile', label: 'حسابي', icon: User, end: false },
] as const

export function BottomNav() {
  return (
    <nav
      aria-label="التنقل الرئيسي"
      className="fixed bottom-4 inset-x-4 z-40 mx-auto max-w-md"
    >
      <div className="glass-overlay flex items-center justify-around rounded-2xl px-2 py-2">
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-[11px] font-medium transition ${
                isActive
                  ? 'text-[#E5C158] bg-[#E5C158]/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`
            }
          >
            <Icon className="h-5 w-5" />
            <span>{label}</span>
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
