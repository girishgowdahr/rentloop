import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  Bell,
  MessageSquare,
  PlusCircle,
  LayoutDashboard,
  User,
  LogOut,
  Menu,
  X,
  MapPin,
  CheckCheck,
  Repeat,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { formatDateTime } from '../utils/formatters';

export const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useSocket();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef(null);
  const profileRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
    setMobileOpen(false);
  };

  const dashboardPath =
    user?.role === 'admin'
      ? '/dashboard/admin'
      : user?.role === 'owner'
      ? '/dashboard/owner'
      : '/dashboard/renter';

  const handleLogout = async () => {
    await logout();
    setProfileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl bg-indigo-900 text-white flex items-center justify-center shadow-sm">
            <Repeat className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="leading-tight">
            <span className="font-display font-extrabold text-lg text-slate-900 tracking-tight">
              Rent<span className="text-emerald-600">Loop</span>
            </span>
          </div>
        </Link>

        {/* Desktop Search */}
        <form
          onSubmit={handleSearch}
          className="hidden md:flex items-center flex-1 max-w-md bg-slate-100 rounded-xl px-3 py-1.5 border border-slate-200 focus-within:border-indigo-600 focus-within:bg-white transition"
        >
          <Search className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search cameras, laptops, drills, tents..."
            className="bg-transparent text-sm text-slate-800 placeholder-slate-400 w-full focus:outline-none"
          />
          <button
            type="submit"
            className="ml-2 px-3 py-1 rounded-lg bg-indigo-900 text-white text-xs font-semibold hover:bg-indigo-800 transition"
          >
            Search
          </button>
        </form>

        {/* Desktop Navigation */}
        <nav className="hidden lg:flex items-center gap-5 text-sm font-medium text-slate-700">
          <Link to="/explore" className="hover:text-indigo-700 transition">
            Explore
          </Link>
          <Link
            to="/explore?view=map"
            className="flex items-center gap-1 hover:text-indigo-700 transition"
          >
            <MapPin className="w-4 h-4 text-emerald-600" />
            Nearby Map
          </Link>

          {isAuthenticated ? (
            <>
              {(user?.role === 'owner' || user?.role === 'admin') && (
                <Link
                  to="/listings/new"
                  className="flex items-center gap-1.5 text-emerald-700 font-semibold hover:text-emerald-800"
                >
                  <PlusCircle className="w-4 h-4" />
                  List Item
                </Link>
              )}

              <Link
                to="/messages"
                className="p-2 rounded-xl hover:bg-slate-100 text-slate-700 relative"
                title="Messages"
              >
                <MessageSquare className="w-5 h-5" />
              </Link>

              {/* Notification Bell */}
              <div className="relative" ref={notifRef}>
                <button
                  type="button"
                  onClick={() => setNotifOpen((p) => !p)}
                  className="p-2 rounded-xl hover:bg-slate-100 text-slate-700 relative"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-emerald-600 text-white text-[10px] font-bold flex items-center justify-center">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50">
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                      <span className="font-semibold text-sm text-slate-900">
                        Notifications
                      </span>
                      <button
                        type="button"
                        onClick={markAllAsRead}
                        className="text-xs text-indigo-700 hover:underline flex items-center gap-1"
                      >
                        <CheckCheck className="w-3.5 h-3.5" />
                        Mark all read
                      </button>
                    </div>
                    <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                      {notifications.length === 0 ? (
                        <p className="p-6 text-center text-xs text-slate-500">
                          You are all caught up!
                        </p>
                      ) : (
                        notifications.slice(0, 8).map((n) => (
                          <div
                            key={n._id}
                            onClick={() => {
                              if (!n.isRead) markAsRead(n._id);
                              setNotifOpen(false);
                              if (n.link) navigate(n.link);
                            }}
                            className={`px-4 py-3 cursor-pointer hover:bg-slate-50 transition ${
                              !n.isRead ? 'bg-indigo-50/50' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-xs font-semibold text-slate-900">
                                {n.title}
                              </p>
                              {!n.isRead && (
                                <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0 mt-1" />
                              )}
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                              {n.message}
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1">
                              {formatDateTime(n.createdAt)}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="block text-center py-2.5 text-xs font-semibold text-indigo-700 bg-slate-50 hover:bg-slate-100 border-t border-slate-100"
                    >
                      View all notifications
                    </Link>
                  </div>
                )}
              </div>

              {/* User Menu */}
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => setProfileOpen((p) => !p)}
                  className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl border border-slate-200 hover:border-slate-300 bg-white transition"
                >
                  <div className="w-7 h-7 rounded-lg bg-indigo-900 text-white text-xs font-bold flex items-center justify-center">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </div>
                  <div className="text-left leading-tight">
                    <p className="text-xs font-semibold text-slate-900 max-w-[100px] truncate">
                      {user?.name}
                    </p>
                    <p className="text-[10px] text-emerald-700 font-semibold uppercase">
                      {user?.role}
                    </p>
                  </div>
                </button>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50">
                    <Link
                      to={dashboardPath}
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <LayoutDashboard className="w-4 h-4 text-indigo-700" />
                      Dashboard
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2.5 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    >
                      <User className="w-4 h-4 text-slate-500" />
                      My Profile
                    </Link>
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2.5 px-4 py-2 text-sm text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="w-4 h-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/login"
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Log in
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 rounded-xl text-sm font-semibold bg-indigo-900 text-white hover:bg-indigo-800 shadow-sm transition"
              >
                Get Started
              </Link>
            </div>
          )}
        </nav>

        {/* Mobile menu button */}
        <button
          type="button"
          onClick={() => setMobileOpen((p) => !p)}
          className="lg:hidden p-2 rounded-xl border border-slate-200 text-slate-700"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="flex gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search items to rent..."
              className="flex-1 px-3 py-2 rounded-xl border border-slate-200 text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-indigo-900 text-white text-sm font-semibold"
            >
              Go
            </button>
          </form>
          <div className="flex flex-col gap-2 text-sm font-medium">
            <Link to="/explore" onClick={() => setMobileOpen(false)} className="py-1.5">
              Explore Products
            </Link>
            <Link to="/explore?view=map" onClick={() => setMobileOpen(false)} className="py-1.5">
              Nearby Map Discovery
            </Link>
            {isAuthenticated ? (
              <>
                <Link to={dashboardPath} onClick={() => setMobileOpen(false)} className="py-1.5">
                  Dashboard ({user?.role})
                </Link>
                {(user?.role === 'owner' || user?.role === 'admin') && (
                  <Link to="/listings/new" onClick={() => setMobileOpen(false)} className="py-1.5 text-emerald-700">
                    + List New Item
                  </Link>
                )}
                <Link to="/messages" onClick={() => setMobileOpen(false)} className="py-1.5">
                  Messages
                </Link>
                <Link to="/notifications" onClick={() => setMobileOpen(false)} className="py-1.5">
                  Notifications ({unreadCount})
                </Link>
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="py-1.5">
                  Profile
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="text-left py-1.5 text-rose-600 font-semibold"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <div className="flex gap-2 pt-2">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-xl border border-slate-200"
                >
                  Log in
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 rounded-xl bg-indigo-900 text-white"
                >
                  Register
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
