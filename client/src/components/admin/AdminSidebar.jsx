import {
  Activity,
  BarChart3,
  CalendarCheck,
  CreditCard,
  LifeBuoy,
  LineChart,
  MapPin,
  MessageSquare,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Tag,
  Users,
  X,
} from 'lucide-react';

export const ADMIN_SIDEBAR_ITEMS = [
  {
    id: 'overview',
    label: 'Dashboard Overview',
    shortTitle: 'Dashboard Overview',
    description: 'Live revenue analytics, booking telemetry, and operational highlights.',
    icon: BarChart3,
  },
  {
    id: 'bookings',
    label: 'Bookings',
    shortTitle: 'Booking Management',
    description: 'Search, review timelines, update statuses, and manage customer reservations.',
    icon: CalendarCheck,
  },
  {
    id: 'payments',
    label: 'Payments',
    shortTitle: 'Payment Management',
    description: 'Track gateway transactions, settled collections, failed attempts, and refunds.',
    icon: CreditCard,
  },
  {
    id: 'packages',
    label: 'Packages',
    shortTitle: 'Package Management',
    description: 'Curate package availability, travel dates, capacity, pricing, and itineraries.',
    icon: Package,
  },
  {
    id: 'destinations',
    label: 'Destinations',
    shortTitle: 'Destination Management',
    description: 'Manage global luxury destinations, seasonal highlights, and galleries.',
    icon: MapPin,
  },
  {
    id: 'users',
    label: 'Users',
    shortTitle: 'User Management',
    description: 'Inspect registered travelers and administrators and manage account status.',
    icon: Users,
  },
  {
    id: 'reviews',
    label: 'Reviews',
    shortTitle: 'Review Verification',
    description: 'Verify authentic reviews, reject policy violations, and moderate ratings.',
    icon: MessageSquare,
  },
  {
    id: 'support',
    label: 'Customer Support',
    shortTitle: 'Customer Support',
    description: 'Respond to traveler queries, update ticket status, and track conversation history.',
    icon: LifeBuoy,
  },
  {
    id: 'activities',
    label: 'Activity Logs',
    shortTitle: 'Activity Logs',
    description: 'Audit customer interactions and administrator actions across the platform.',
    icon: Activity,
  },
  {
    id: 'coupons',
    label: 'Coupons',
    shortTitle: 'Promotional Coupons',
    description: 'Create, pause, or retire discount vouchers and promotional offers.',
    icon: Tag,
  },
  {
    id: 'analytics',
    label: 'Reports & Analytics',
    shortTitle: 'Reports & Analytics',
    description: 'Deep-dive destination rankings, package engagement, and revenue reports.',
    icon: LineChart,
  },
  {
    id: 'settings',
    label: 'Settings',
    shortTitle: 'Admin Settings',
    description: 'Manage your administrator profile, preferences, and security credentials.',
    icon: Settings,
  },
];

export default function AdminSidebar({
  activeTab,
  onSelectTab,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  badges = {},
}) {
  const renderNavList = (isCollapsed) => (
    <nav aria-label="Admin sidebar navigation" className="flex-1 overflow-y-auto px-3 py-4">
      <ul className="space-y-1.5">
        {ADMIN_SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          const badgeCount = badges[item.id] || 0;

          return (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile?.();
                }}
                title={isCollapsed ? item.label : undefined}
                aria-current={active ? 'page' : undefined}
                className={`group relative flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-left text-xs font-medium transition-all duration-200 ${
                  isCollapsed ? 'justify-center px-2.5' : ''
                } ${
                  active
                    ? 'bg-gold-400 font-semibold text-ocean-950 shadow-sm'
                    : 'text-ivory-100/80 hover:bg-white/10 hover:text-gold-300'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-transform duration-200 ${
                    active ? 'text-ocean-950' : 'text-gold-300/85 group-hover:scale-110 group-hover:text-gold-300'
                  }`}
                />
                {!isCollapsed && (
                  <>
                    <span className="flex-1 truncate">{item.label}</span>
                    {badgeCount > 0 && (
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          active ? 'bg-ocean-950 text-gold-300' : 'bg-gold-400/20 text-gold-300'
                        }`}
                      >
                        {badgeCount}
                      </span>
                    )}
                  </>
                )}
                {isCollapsed && badgeCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-gold-400" />
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );

  return (
    <>
      {/* Fixed Desktop Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-gold-400/20 bg-ocean-950 text-ivory-50 shadow-editorial transition-all duration-300 lg:flex ${
          collapsed ? 'w-20' : 'w-64'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`flex items-center border-b border-white/10 px-4 py-4 ${
            collapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => onSelectTab('overview')}
            className="flex items-center gap-2.5 text-left focus:outline-none"
            title="TravelEase Admin"
          >
            <img
              src="/images/travelease-logo.png"
              alt="TravelEase"
              className="h-9 w-auto shrink-0 object-contain"
            />
            {!collapsed && (
              <div>
                <p className="font-editorial text-lg font-semibold leading-tight text-white">TravelEase</p>
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">
                  Admin Suite
                </p>
              </div>
            )}
          </button>

          {!collapsed && (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 text-ivory-200 transition hover:border-gold-400/50 hover:text-gold-300"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="flex justify-center border-b border-white/10 py-2.5">
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label="Expand sidebar"
              title="Expand sidebar"
              className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/15 text-ivory-200 transition hover:border-gold-400/50 hover:text-gold-300"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          </div>
        )}

        {renderNavList(collapsed)}
      </aside>

      {/* Mobile Responsive Slide-Over Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Admin navigation menu">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 flex h-full w-72 max-w-[85vw] flex-col border-r border-gold-400/25 bg-ocean-950 text-ivory-50 shadow-editorial">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
              <div className="flex items-center gap-2.5">
                <img
                  src="/images/travelease-logo.png"
                  alt="TravelEase"
                  className="h-9 w-auto object-contain"
                />
                <div>
                  <p className="font-editorial text-lg font-semibold leading-tight text-white">TravelEase</p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-300">
                    Admin Suite
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCloseMobile}
                aria-label="Close navigation menu"
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 text-ivory-100 hover:text-gold-300"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavList(false)}
          </aside>
        </div>
      )}
    </>
  );
}
