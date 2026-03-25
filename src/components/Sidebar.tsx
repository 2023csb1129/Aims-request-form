'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut } from 'next-auth/react'
import { Role } from '@prisma/client'

interface NavItem {
  href: string
  label: string
  icon: React.ReactNode
}

const studentNav: NavItem[] = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  },
  {
    href: '/dashboard/submit',
    label: 'Submit Request',
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>,
  },
  {
    href: '/dashboard/requests',
    label: 'My Requests',
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>,
  },
]

const approverNav: NavItem[] = [
  {
    href: '/dashboard',
    label: 'Dashboard',
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  },
  {
    href: '/dashboard/pending',
    label: 'Pending Reviews',
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  },
  {
    href: '/dashboard/history',
    label: 'Review History',
    icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 013 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>,
  },
]

function getNavItems(role: Role): NavItem[] {
  if (role === Role.STUDENT) return studentNav
  
  // If the user is an admin (Dean or DR_ACADEMICS), inject the "All Requests" tab
  if (role === Role.DEAN || role === Role.DR_ACADEMICS) {
    return [
      ...approverNav,
      {
        href: '/dashboard/all-requests',
        label: 'All Requests (Global)',
        icon: <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/></svg>,
      }
    ]
  }

  return approverNav
}

interface SidebarProps {
  user: {
    name?: string | null
    email?: string | null
    role: Role
    department?: string | null
    entryNo?: string | null
  }
}

export default function Sidebar({ user }: SidebarProps) {
  const pathname = usePathname()
  const navItems = getNavItems(user.role)

  const roleColors: Record<Role, string> = {
    [Role.STUDENT]: 'from-blue-500 to-blue-600',
    [Role.INSTRUCTOR]: 'from-purple-500 to-purple-600',
    [Role.FACULTY_ADVISOR]: 'from-cyan-500 to-cyan-600',
    [Role.HOD]: 'from-orange-500 to-orange-600',
    [Role.JUNIOR_ASSISTANT]: 'from-green-500 to-green-600',
    [Role.SUPERINTENDENT]: 'from-teal-500 to-teal-600',
    [Role.DR_ACADEMICS]: 'from-red-500 to-red-600',
    [Role.DEAN]: 'from-yellow-500 to-yellow-600',
  }

  const roleLabel: Record<Role, string> = {
    [Role.STUDENT]: 'Student',
    [Role.INSTRUCTOR]: 'Instructor',
    [Role.FACULTY_ADVISOR]: 'Faculty Advisor',
    [Role.HOD]: 'Head of Department',
    [Role.JUNIOR_ASSISTANT]: 'Junior Assistant',
    [Role.SUPERINTENDENT]: 'Superintendent',
    [Role.DR_ACADEMICS]: 'DR Academics',
    [Role.DEAN]: 'Dean of Academics',
  }

  return (
    <aside className="sidebar flex flex-col">
      {/* Logo */}
      <div className="p-4 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
              <path d="M6 12v5c3 3 9 3 12 0v-5"/>
            </svg>
          </div>
          <div>
            <p className="text-xs font-bold text-white leading-tight">IIT Ropar</p>
            <p className="text-xs text-gray-500 leading-tight">SARWS</p>
          </div>
        </div>
      </div>

      {/* User Info */}
      <div className="p-4 border-b border-gray-800">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${roleColors[user.role]} flex items-center justify-center text-white font-bold text-sm flex-shrink-0`}>
            {user.name?.charAt(0).toUpperCase() || 'U'}
          </div>
          <div className="overflow-hidden">
            <p className="text-sm font-semibold text-white truncate">{user.name}</p>
            <p className="text-xs text-gray-400 truncate">{user.entryNo || user.email?.split('@')[0]}</p>
            <span className="text-xs text-indigo-400 font-medium">{roleLabel[user.role]}</span>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 py-3 overflow-y-auto">
        <p className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Navigation</p>
        {navItems.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className={`sidebar-nav-item ${pathname === item.href ? 'active' : ''}`}
          >
            {item.icon}
            {item.label}
          </Link>
        ))}

        {/* Profile */}
        <div className="mt-4 pt-4 border-t border-gray-800">
          <p className="px-4 text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">Account</p>
          <Link href="/dashboard/profile" className={`sidebar-nav-item ${pathname === '/dashboard/profile' ? 'active' : ''}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
            </svg>
            Profile
          </Link>
        </div>
      </nav>

      {/* Sign Out */}
      <div className="p-4 border-t border-gray-800">
        <button
          onClick={() => signOut({ callbackUrl: '/login' })}
          className="btn-ghost w-full justify-center text-sm"
          id="signout-btn"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
          </svg>
          Sign Out
        </button>
      </div>
    </aside>
  )
}
