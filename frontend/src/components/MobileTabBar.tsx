'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface Tab {
  href: string;
  icon: string;
  label: string;
  match: (path: string) => boolean;
}

const TABS: Tab[] = [
  {
    href: '/',
    icon: 'fa-home',
    label: '首页',
    match: (p) => p === '/',
  },
  {
    href: '/search',
    icon: 'fa-search',
    label: '搜索',
    match: (p) => p === '/search',
  },
  {
    href: '/submit',
    icon: 'fa-plus-circle',
    label: '提交',
    match: (p) => p === '/submit',
  },
  {
    href: '/messages',
    icon: 'fa-comments',
    label: '留言',
    match: (p) => p === '/messages',
  },
  {
    href: '/tip',
    icon: 'fa-heart',
    label: '打赏',
    match: (p) => p === '/tip',
  },
  {
    href: '/admin/login',
    icon: 'fa-user-shield',
    label: '管理',
    match: (p) => p.startsWith('/admin'),
  },
];

export function MobileTabBar() {
  const pathname = usePathname() || '/';

  return (
    <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-background border-t pb-[env(safe-area-inset-bottom)]">
      <div className="flex justify-around items-stretch h-14">
        {TABS.map((tab) => {
          const active = tab.match(pathname);
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={`flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors ${
                active ? 'text-primary' : 'text-muted-foreground'
              }`}
            >
              <i className={`fas ${tab.icon} text-lg`} />
              <span className="text-[10px]">{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
