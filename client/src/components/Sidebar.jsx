import BrandLogo from './BrandLogo';
import {
  ChartBarIcon,
  HomeIcon,
  ListIcon,
  LogoutIcon,
  PlusIcon,
  UserIcon,
} from './Icons';

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', Icon: HomeIcon },
  { id: 'add', label: 'Add Reading', Icon: PlusIcon },
  { id: 'readings', label: 'Readings', Icon: ListIcon },
  { id: 'reports', label: 'Reports', Icon: ChartBarIcon },
  { id: 'profile', label: 'Profile', Icon: UserIcon },
];

export default function Sidebar({ activeTab, onSelectTab, onLogout }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-top">
        <div className="sidebar-brand">
          <BrandLogo size={34} dark />
        </div>

        <nav className="nav-list" aria-label="Main navigation">
          {NAV_ITEMS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              className={activeTab === id ? 'nav-item active' : 'nav-item'}
              onClick={() => onSelectTab(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </div>

      <button type="button" className="logout-btn" onClick={onLogout}>
        <LogoutIcon size={18} />
        <span>Logout</span>
      </button>
    </aside>
  );
}
