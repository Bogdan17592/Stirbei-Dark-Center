import type { ReactNode } from 'react';
import { Link, useLocation } from 'wouter';

export type NavKey = 'about' | 'spaces' | 'events' | 'booking' | 'faq' | 'gallery' | 'coworking' | 'contact';
type NavItem = { key: NavKey; to: string; route: boolean };

export const headerItems: NavItem[] = [
  { key: 'about', to: 'story', route: false },
  { key: 'gallery', to: '/gallery', route: true },
  { key: 'coworking', to: '/coworking', route: true },
  { key: 'contact', to: '/contact', route: true },
];

export const navItems: NavItem[] = [
  { key: 'about', to: 'story', route: false },
  { key: 'spaces', to: 'spaces', route: false },
  { key: 'events', to: 'events', route: false },
  { key: 'booking', to: '/contact#booking', route: true },
  { key: 'faq', to: 'faq', route: false },
  { key: 'gallery', to: '/gallery', route: true },
  { key: 'coworking', to: '/coworking', route: true },
  { key: 'contact', to: '/contact', route: true },
];

type Props = { item: NavItem; className?: string; activeClassName?: string; onClick?: () => void; testId: string; children: ReactNode; style?: React.CSSProperties };

/** Route items use wouter Links; home anchors scroll in place on "/" and navigate to "/#id" elsewhere. */
export function NavLink({ item, className = '', activeClassName = '', onClick, testId, children, style }: Props) {
  const [location] = useLocation();
  if (item.route) {
    const active = location === item.to.split('#')[0];
    return <Link href={item.to} onClick={onClick} aria-current={active ? 'page' : undefined} className={`${className} ${active ? activeClassName : ''}`} data-testid={testId} style={style}>{children}</Link>;
  }
  if (location === '/') return <a href={`#${item.to}`} onClick={onClick} className={className} data-testid={testId} style={style}>{children}</a>;
  return <Link href={`/#${item.to}`} onClick={onClick} className={className} data-testid={testId} style={style}>{children}</Link>;
}
