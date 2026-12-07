import { useEffect, useState } from 'react';
import {
  LayoutDashboard,
  CalendarCheck,
  Scissors,
  Users,
  Tag,
  Plus,
  Trash2,
  Edit3,
  LogOut,
  IndianRupee,
  Menu,
  X,
  MessageSquare,
  RefreshCw,
  Search,
  KeyRound
} from 'lucide-react';
import { apiFetch } from './api/client';

const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Assigned', 'Completed', 'Cancelled'];

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('bnh_admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [tab, setTab] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [beauticians, setBeauticians] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [inquiries, setInquiries] = useState({ partners: [], contacts: [] });
  const [statusFilter, setStatusFilter] = useState('All');
  const [bookingSearch, setBookingSearch] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [serviceCatFilter, setServiceCatFilter] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const [pwModal, setPwModal] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [svcModal, setSvcModal] = useState(null);
  const [svcForm, setSvcForm] = useState({
    category_id: '',
    name: '',
    description: '',
    inclusions: '',
    duration_mins: 45,
    original_price: '',
    price: '',
    image: '',
    badge: '',
    service_mode: 'both',
    is_package: false
  });

  const [beautForm, setBeautForm] = useState({
    name: '',
    phone: '',
    specialty: '',
    city: 'Mayur Vihar Phase 1, Delhi'
  });
  const [couponForm, setCouponForm] = useState({
    code: '',
    discount_type: 'percent',
    discount_value: 20,
    min_order: 500,
    max_discount: 500
  });

  const isAdmin = user?.role === 'admin';

  function showToast(message, type = 'success') {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2900 ? null : prev));
    }, 3000);
  }

  async function loadAdminData() {
    if (!isAdmin) return;
    try {
      const [sRes, bRes, svRes, cRes, btRes, cpRes, inqRes] = await Promise.all([
        apiFetch('/admin/stats'),
        apiFetch(`/admin/bookings?status=${statusFilter}`),
        apiFetch('/admin/services'),
        apiFetch('/categories'),
        apiFetch('/admin/beauticians'),
        apiFetch('/admin/coupons'),
        apiFetch('/admin/inquiries')
      ]);
      setStats(sRes.stats);
      setBookings(bRes.bookings || []);
      setServices(svRes.services || []);
      setCategories(cRes.categories || []);
      setBeauticians(btRes.beauticians || []);
      setCoupons(cpRes.coupons || []);
      setInquiries(inqRes || { partners: [], contacts: [] });
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  useEffect(() => {
    loadAdminData();
  }, [isAdmin, statusFilter]);

  function handleLoginSuccess(data) {
    localStorage.setItem('bnh_admin_token', data.token);
    localStorage.setItem('bnh_admin_user', JSON.stringify(data.user));
    setUser(data.user);
    showToast(`Welcome, ${data.user.name}`);
  }

  function handleLogout() {
    localStorage.removeItem('bnh_admin_token');
    localStorage.removeItem('bnh_admin_user');
    setUser(null);
  }

  async function handleAdminLogin(e) {
    e.preventDefault();
    try {
      const data = await apiFetch('/auth/login', {
        method: 'POST',
        body: JSON.stringify(loginForm)
      });
      if (data.user.role !== 'admin') {
        showToast('This account does not have admin privileges', 'error');
        return;
      }
      handleLoginSuccess(data);
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(pwForm)
      });
      setPwModal(false);
      setPwForm({ currentPassword: '', newPassword: '' });
      showToast('Admin password updated successfully');
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function updateBooking(id, patch) {
    try {
      await apiFetch(`/admin/bookings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
      showToast('Booking updated');
      loadAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  function openNewServiceModal() {
    setSvcForm({
      category_id: categories[0]?.id || '',
      name: '',
      description: '',
      inclusions: '',
      duration_mins: 45,
      original_price: '',
      price: '',
      image: '',
      badge: '',
      service_mode: 'both',
      is_package: false
    });
    setSvcModal('new');
  }

  function openEditServiceModal(svc) {
    setSvcForm({
      category_id: svc.category_id,
      name: svc.name,
      description: svc.description || '',
      inclusions: svc.inclusions || '',
      duration_mins: svc.duration_mins,
      original_price: svc.original_price,
      price: svc.price,
      image: svc.image || '',
      badge: svc.badge || '',
      service_mode: svc.service_mode,
      is_package: Boolean(svc.is_package)
    });
    setSvcModal(svc.id);
  }

  async function handleSaveService(e) {
    e.preventDefault();
    try {
      if (svcModal === 'new') {
        await apiFetch('/admin/services', {
          method: 'POST',
          body: JSON.stringify(svcForm)
        });
        showToast('Service created');
      } else {
        await apiFetch(`/admin/services/${svcModal}`, {
          method: 'PUT',
          body: JSON.stringify(svcForm)
        });
        showToast('Service updated');
      }
      setSvcModal(null);
      loadAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function toggleServiceActive(svc) {
    await apiFetch(`/admin/services/${svc.id}`, {
      method: 'PUT',
      body: JSON.stringify({ is_active: !svc.is_active })
    });
    loadAdminData();
  }

  async function deleteService(id) {
    if (!confirm('Delete this service permanently?')) return;
    await apiFetch(`/admin/services/${id}`, { method: 'DELETE' });
    showToast('Service deleted');
    loadAdminData();
  }

  async function handleAddBeautician(e) {
    e.preventDefault();
    try {
      await apiFetch('/admin/beauticians', {
        method: 'POST',
        body: JSON.stringify(beautForm)
      });
      setBeautForm({
        name: '',
        phone: '',
        specialty: '',
        city: 'Mayur Vihar Phase 1, Delhi'
      });
      showToast('Beautician added');
      loadAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  async function handleAddCoupon(e) {
    e.preventDefault();
    try {
      await apiFetch('/admin/coupons', {
        method: 'POST',
        body: JSON.stringify(couponForm)
      });
      setCouponForm({
        code: '',
        discount_type: 'percent',
        discount_value: 20,
        min_order: 500,
        max_discount: 500
      });
      showToast('Coupon created');
      loadAdminData();
    } catch (err) {
      showToast(err.message, 'error');
    }
  }

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
    { id: 'services', label: 'Services & Packages', icon: Scissors },
    { id: 'beauticians', label: 'Beauticians', icon: Users },
    { id: 'coupons', label: 'Promo Coupons', icon: Tag },
    { id: 'inquiries', label: 'Inquiries & Partners', icon: MessageSquare }
  ];

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#121014] flex items-center justify-center p-4">
        <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6 border border-[#D4AF37]/30">
          <div className="text-center space-y-2">
            <img
              src="/bnh-logo.jpg"
              alt="B&H Beauty & Hair"
              className="w-20 h-20 rounded-full object-cover ring-2 ring-[#D4AF37] mx-auto shadow-md"
            />
            <h1 className="font-serif-display text-2xl font-bold text-[#121014] pt-2">
              B&amp;H Admin Portal
            </h1>
            <p className="text-xs text-gray-500">
              Dedicated Management Console for B&amp;H Beauty &amp; Hair Academy
            </p>
          </div>

          <form onSubmit={handleAdminLogin} className="space-y-3.5">
            <input
              type="email"
              required
              placeholder="Admin Email"
              value={loginForm.email}
              onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#7A132B]"
            />
            <input
              type="password"
              required
              placeholder="Password"
              value={loginForm.password}
              onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#7A132B]"
            />
            <button
              type="submit"
              className="w-full bg-[#121014] hover:bg-[#7A132B] text-[#F5D06B] hover:text-white font-bold py-3 rounded-full text-sm transition cursor-pointer"
            >
              Sign In to Admin Portal
            </button>
          </form>
        </div>

        {/* CHANGE PASSWORD MODAL */}
      {pwModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleChangePassword}
            className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-3.5 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-[#121014]">Change Admin Password</h3>
            <input
              type="password"
              required
              placeholder="Current Password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="New Password (min 6 chars)"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPwModal(false)}
                className="px-4 py-2 rounded-full text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#7A132B] text-white px-5 py-2 rounded-full text-xs font-bold cursor-pointer"
              >
                Update Password
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
          <div
            className={`fixed bottom-5 right-5 z-50 px-5 py-3 rounded-full text-xs font-bold shadow-xl text-white ${
              toast.type === 'error' ? 'bg-red-600' : 'bg-[#7A132B]'
            }`}
          >
            {toast.message}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="min-h-screen flex bg-[#FBF9F5]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#121014] text-white flex-col justify-between p-5 shrink-0 border-r border-[#D4AF37]/20">
        <div className="space-y-8">
          <div className="flex items-center gap-3 pb-4 border-b border-white/10">
            <img
              src="/bnh-logo.jpg"
              alt="B&H"
              className="w-11 h-11 rounded-full object-cover ring-2 ring-[#D4AF37]"
            />
            <div className="leading-none">
              <span className="font-serif-display text-lg font-bold text-[#F5D06B] block">
                B&amp;H Admin
              </span>
              <span className="text-[10px] tracking-widest uppercase text-stone-400">
                Control Panel
              </span>
            </div>
          </div>

          <nav className="space-y-1.5">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-bold transition cursor-pointer ${
                  tab === item.id
                    ? 'bg-[#7A132B] text-white shadow-sm'
                    : 'text-stone-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="pt-4 border-t border-white/10 space-y-3">
          <div className="text-xs">
            <p className="font-bold text-[#F5D06B]">{user.name}</p>
            <p className="text-stone-400 text-[11px] truncate">{user.email}</p>
          </div>
          <button
            onClick={() => setPwModal(true)}
            className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-[#D4AF37] hover:text-[#121014] text-white text-xs font-bold py-2.5 rounded-xl transition cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" /> Change Password
          </button>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-red-600/80 text-white text-xs font-bold py-2.5 rounded-xl transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Logout
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Top Bar */}
        <header className="lg:hidden bg-[#121014] text-white px-4 py-3 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-2.5">
            <img
              src="/bnh-logo.jpg"
              alt="B&H"
              className="w-8 h-8 rounded-full object-cover ring-1 ring-[#D4AF37]"
            />
            <span className="font-serif-display text-base font-bold text-[#F5D06B]">
              B&amp;H Admin
            </span>
          </div>
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 rounded-lg hover:bg-white/10"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </header>

        {sidebarOpen && (
          <div className="lg:hidden bg-[#121014] text-white px-4 pb-4 space-y-1.5 border-b border-[#D4AF37]/20">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setTab(item.id);
                  setSidebarOpen(false);
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold ${
                  tab === item.id ? 'bg-[#7A132B] text-white' : 'text-stone-300'
                }`}
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </button>
            ))}
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-red-400"
            >
              <LogOut className="w-4 h-4" /> Logout
            </button>
          </div>
        )}

        <main className="p-4 sm:p-6 lg:p-8 space-y-6 max-w-7xl w-full mx-auto">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#7A132B]">
                B&amp;H Management Console
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold text-[#121014] capitalize">
                {navItems.find((n) => n.id === tab)?.label}
              </h1>
            </div>
            <button
              type="button"
              onClick={async () => {
                setRefreshing(true);
                await loadAdminData();
                setRefreshing(false);
                showToast('Dashboard refreshed');
              }}
              className="flex items-center gap-2 bg-white border border-stone-200 hover:border-[#7A132B] text-[#121014] text-xs font-bold px-4 py-2.5 rounded-full shadow-2xs transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh Data
            </button>
          </div>

          {/* OVERVIEW TAB */}
          {tab === 'overview' && stats && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500">Total Revenue</p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-[#121014] mt-1.5 flex items-center">
                      <IndianRupee className="w-5 h-5 text-[#7A132B]" />
                      {stats.totalRevenue.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-rose-50 text-[#7A132B] flex items-center justify-center">
                    <IndianRupee className="w-5 h-5" />
                  </span>
                </div>
                <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500">Total Bookings</p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-[#121014] mt-1.5">
                      {stats.totalBookings}
                    </p>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-[#121014] text-[#F5D06B] flex items-center justify-center">
                    <CalendarCheck className="w-5 h-5" />
                  </span>
                </div>
                <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500">Pending Approval</p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-1.5">
                      {stats.pendingBookings}
                    </p>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center font-extrabold text-sm">
                    !
                  </span>
                </div>
                <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500">Active Services</p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-emerald-600 mt-1.5">
                      {stats.activeServices}
                    </p>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <Scissors className="w-5 h-5" />
                  </span>
                </div>
              </div>

              <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-2xs">
                <h3 className="font-bold text-[#121014] mb-4">Recent Bookings</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-stone-100 text-gray-500">
                        <th className="pb-3 font-semibold">Code</th>
                        <th className="pb-3 font-semibold">Customer</th>
                        <th className="pb-3 font-semibold">City &amp; Slot</th>
                        <th className="pb-3 font-semibold">Total</th>
                        <th className="pb-3 font-semibold">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-stone-100">
                      {bookings.slice(0, 8).map((b) => (
                        <tr key={b.id}>
                          <td className="py-3 font-bold text-[#7A132B]">{b.booking_code}</td>
                          <td className="py-3">
                            <p className="font-semibold text-[#121014]">{b.customer_name}</p>
                            <p className="text-gray-400">{b.customer_phone}</p>
                          </td>
                          <td className="py-3">
                            {b.city} • {b.booking_date} ({b.time_slot})
                          </td>
                          <td className="py-3 font-bold">₹{b.total}</td>
                          <td className="py-3">
                            <span className="px-2.5 py-1 rounded-full bg-rose-50 text-[#7A132B] font-bold">
                              {b.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* BOOKINGS TAB */}
          {tab === 'bookings' && (
            <div className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4 shadow-2xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-wrap">
                  <h2 className="text-lg font-bold text-[#121014]">All Customer Bookings</h2>
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={bookingSearch}
                      onChange={(e) => setBookingSearch(e.target.value)}
                      placeholder="Search code, name, phone..."
                      className="pl-8 pr-3 py-1.5 rounded-full border border-stone-200 text-xs focus:outline-none focus:border-[#7A132B]"
                    />
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {['All', ...BOOKING_STATUSES].map((st) => (
                    <button
                      key={st}
                      onClick={() => setStatusFilter(st)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold cursor-pointer ${
                        statusFilter === st
                          ? 'bg-[#7A132B] text-white'
                          : 'bg-rose-50 text-gray-700 hover:bg-rose-100'
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-100 text-gray-500">
                      <th className="pb-3 font-semibold">Ref</th>
                      <th className="pb-3 font-semibold">Customer &amp; Address</th>
                      <th className="pb-3 font-semibold">Services</th>
                      <th className="pb-3 font-semibold">Slot</th>
                      <th className="pb-3 font-semibold">Amount</th>
                      <th className="pb-3 font-semibold">Assign Beautician</th>
                      <th className="pb-3 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {bookings
                      .filter((b) => {
                        if (!bookingSearch.trim()) return true;
                        const q = bookingSearch.toLowerCase();
                        return (
                          b.booking_code?.toLowerCase().includes(q) ||
                          b.customer_name?.toLowerCase().includes(q) ||
                          b.customer_phone?.includes(q)
                        );
                      })
                      .map((b) => (
                      <tr key={b.id} className="align-top">
                        <td className="py-3 font-bold text-[#7A132B]">{b.booking_code}</td>
                        <td className="py-3 max-w-xs">
                          <p className="font-bold text-[#121014]">
                            {b.customer_name} ({b.customer_phone})
                          </p>
                          <p className="text-gray-500 mt-0.5">
                            {b.city} — {b.address}
                          </p>
                        </td>
                        <td className="py-3">
                          {b.items?.map((i) => (
                            <p key={i.id}>
                              {i.service_name} × {i.quantity}
                            </p>
                          ))}
                        </td>
                        <td className="py-3 whitespace-nowrap">
                          <p className="font-semibold">{b.booking_date}</p>
                          <p className="text-gray-500">{b.time_slot}</p>
                        </td>
                        <td className="py-3 font-bold">
                          ₹{b.total}
                          <span className="block text-[10px] font-normal text-gray-400">
                            {b.payment_method}
                          </span>
                        </td>
                        <td className="py-3">
                          <select
                            value={b.beautician_id || ''}
                            onChange={(e) =>
                              updateBooking(b.id, {
                                beautician_id: e.target.value,
                                status:
                                  e.target.value && b.status === 'Pending' ? 'Assigned' : b.status
                              })
                            }
                            className="border border-gray-200 rounded-lg px-2 py-1.5 bg-white text-xs"
                          >
                            <option value="">Unassigned</option>
                            {beauticians.map((bt) => (
                              <option key={bt.id} value={bt.id}>
                                {bt.name} ({bt.city})
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3">
                          <select
                            value={b.status}
                            onChange={(e) => updateBooking(b.id, { status: e.target.value })}
                            className="border border-gray-200 rounded-lg px-2 py-1.5 bg-white text-xs font-semibold"
                          >
                            {BOOKING_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s}
                              </option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SERVICES TAB */}
          {tab === 'services' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-[#121014]">
                  Services &amp; Packages ({services.length})
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={serviceSearch}
                      onChange={(e) => setServiceSearch(e.target.value)}
                      placeholder="Search service..."
                      className="pl-8 pr-3 py-2 rounded-full border border-stone-200 bg-white text-xs focus:outline-none focus:border-[#7A132B]"
                    />
                  </div>
                  <select
                    value={serviceCatFilter}
                    onChange={(e) => setServiceCatFilter(e.target.value)}
                    className="px-3 py-2 rounded-full border border-stone-200 bg-white text-xs font-semibold focus:outline-none"
                  >
                    <option value="All">All Categories</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.slug}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={async () => {
                      if (!confirm('Sync official 112-service rate card?')) return;
                      const res = await apiFetch('/admin/import-rate-card', { method: 'POST' });
                      showToast(`Synced ${res.services} services across ${res.categories} categories`);
                      loadAdminData();
                    }}
                    className="bg-white border border-stone-200 hover:border-[#7A132B] text-[#121014] text-xs font-bold px-4 py-2.5 rounded-full cursor-pointer transition"
                  >
                    Sync 112-Service Rate Card
                  </button>
                  <button
                    onClick={openNewServiceModal}
                    className="bg-[#7A132B] hover:bg-[#121014] text-white text-xs font-bold px-4 py-2.5 rounded-full flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Plus className="w-4 h-4" /> Add Service
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {services
                  .filter((svc) => {
                    if (serviceCatFilter !== 'All' && svc.category_slug !== serviceCatFilter) {
                      return false;
                    }
                    if (serviceSearch.trim()) {
                      return svc.name.toLowerCase().includes(serviceSearch.toLowerCase());
                    }
                    return true;
                  })
                  .map((svc) => (
                  <div
                    key={svc.id}
                    className={`bg-white rounded-2xl border p-4 flex gap-3 ${
                      svc.is_active ? 'border-stone-200' : 'border-gray-200 opacity-60'
                    }`}
                  >
                    <img
                      src={svc.image}
                      alt={svc.name}
                      className="w-20 h-20 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-bold text-[#7A132B] uppercase">
                        {svc.category_name}
                      </p>
                      <h4 className="font-bold text-sm text-[#121014] truncate">{svc.name}</h4>
                      <p className="text-xs text-gray-500 mt-0.5">
                        ₹{svc.price}{' '}
                        <span className="line-through text-gray-400">₹{svc.original_price}</span> •{' '}
                        {svc.duration_mins}m
                      </p>
                      <div className="flex items-center gap-2 mt-2.5">
                        <button
                          onClick={() => openEditServiceModal(svc)}
                          className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" /> Edit
                        </button>
                        <button
                          onClick={() => toggleServiceActive(svc)}
                          className="text-xs font-semibold text-gray-600 hover:underline cursor-pointer"
                        >
                          {svc.is_active ? 'Disable' : 'Enable'}
                        </button>
                        <button
                          onClick={() => deleteService(svc.id)}
                          className="text-xs font-semibold text-red-600 hover:underline flex items-center gap-1 ml-auto cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* BEAUTICIANS TAB */}
          {tab === 'beauticians' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleAddBeautician}
                className="bg-white rounded-3xl border border-stone-200 p-6 space-y-3 h-fit"
              >
                <h3 className="font-bold text-[#121014]">Add New Beautician</h3>
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={beautForm.name}
                  onChange={(e) => setBeautForm({ ...beautForm, name: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                />
                <input
                  type="tel"
                  required
                  placeholder="Phone Number"
                  value={beautForm.phone}
                  onChange={(e) => setBeautForm({ ...beautForm, phone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="Specialty (e.g. Bridal & Facial)"
                  value={beautForm.specialty}
                  onChange={(e) => setBeautForm({ ...beautForm, specialty: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                />
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={beautForm.city}
                  onChange={(e) => setBeautForm({ ...beautForm, city: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                />
                <button
                  type="submit"
                  className="w-full bg-[#7A132B] text-white font-bold py-2.5 rounded-full text-sm cursor-pointer"
                >
                  Add Expert
                </button>
              </form>

              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
                {beauticians.map((bt) => (
                  <div
                    key={bt.id}
                    className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center justify-between"
                  >
                    <div>
                      <h4 className="font-bold text-[#121014]">{bt.name}</h4>
                      <p className="text-xs text-[#7A132B] font-semibold">{bt.specialty}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {bt.city} • {bt.phone}
                      </p>
                    </div>
                    <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
                      ★ {bt.rating}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COUPONS TAB */}
          {tab === 'coupons' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <form
                onSubmit={handleAddCoupon}
                className="bg-white rounded-3xl border border-stone-200 p-6 space-y-3 h-fit"
              >
                <h3 className="font-bold text-[#121014]">Create Promo Coupon</h3>
                <input
                  type="text"
                  required
                  placeholder="Code (e.g. FESTIVE25)"
                  value={couponForm.code}
                  onChange={(e) =>
                    setCouponForm({ ...couponForm, code: e.target.value.toUpperCase() })
                  }
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm uppercase"
                />
                <select
                  value={couponForm.discount_type}
                  onChange={(e) => setCouponForm({ ...couponForm, discount_type: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm bg-white"
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
                <input
                  type="number"
                  required
                  placeholder="Discount Value"
                  value={couponForm.discount_value}
                  onChange={(e) => setCouponForm({ ...couponForm, discount_value: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                />
                <input
                  type="number"
                  required
                  placeholder="Min Order (₹)"
                  value={couponForm.min_order}
                  onChange={(e) => setCouponForm({ ...couponForm, min_order: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                />
                <button
                  type="submit"
                  className="w-full bg-[#7A132B] text-white font-bold py-2.5 rounded-full text-sm cursor-pointer"
                >
                  Create Coupon
                </button>
              </form>

              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
                {coupons.map((cp) => (
                  <div
                    key={cp.id}
                    className="bg-white rounded-2xl border border-stone-200 p-4 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-extrabold text-[#7A132B] text-base">{cp.code}</span>
                      <p className="text-xs text-gray-600 mt-1">
                        {cp.discount_type === 'percent'
                          ? `${cp.discount_value}% OFF`
                          : `₹${cp.discount_value} FLAT OFF`}{' '}
                        • Min ₹{cp.min_order}
                      </p>
                    </div>
                    <button
                      onClick={async () => {
                        await apiFetch(`/admin/coupons/${cp.id}`, {
                          method: 'PATCH',
                          body: JSON.stringify({ is_active: !cp.is_active })
                        });
                        loadAdminData();
                      }}
                      className={`text-xs font-bold px-3 py-1 rounded-full cursor-pointer ${
                        cp.is_active ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {cp.is_active ? 'Active' : 'Disabled'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* INQUIRIES & PARTNERS TAB */}
          {tab === 'inquiries' && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4">
                <h2 className="text-base font-bold text-[#121014]">
                  Partner Applications ({inquiries.partners.length})
                </h2>
                {inquiries.partners.length === 0 ? (
                  <p className="text-xs text-gray-400">No partner applications yet.</p>
                ) : (
                  <div className="space-y-3">
                    {inquiries.partners.map((p) => (
                      <div
                        key={p.id}
                        className="p-4 rounded-2xl border border-stone-100 bg-stone-50/50 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-bold text-sm text-[#121014]">{p.name}</p>
                          <p className="text-xs text-[#7A132B] font-semibold">
                            {p.specialty} • {p.city}
                          </p>
                          <p className="text-xs text-gray-500 mt-0.5">{p.phone}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          {p.status === 'Pending' ? (
                            <button
                              onClick={async () => {
                                await apiFetch(`/admin/inquiries/partner/${p.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: 'Approved' })
                                });
                                showToast(`${p.name} approved & added to Beauticians!`);
                                loadAdminData();
                              }}
                              className="bg-emerald-600 text-white text-xs font-bold px-3 py-1.5 rounded-full cursor-pointer"
                            >
                              Approve
                            </button>
                          ) : (
                            <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
                              {p.status}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4">
                <h2 className="text-base font-bold text-[#121014]">
                  Customer Contact Inquiries ({inquiries.contacts.length})
                </h2>
                {inquiries.contacts.length === 0 ? (
                  <p className="text-xs text-gray-400">No contact inquiries yet.</p>
                ) : (
                  <div className="space-y-3">
                    {inquiries.contacts.map((c) => (
                      <div
                        key={c.id}
                        className="p-4 rounded-2xl border border-stone-100 bg-stone-50/50 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <p className="font-bold text-sm text-[#121014]">
                            {c.name} ({c.phone})
                          </p>
                          <button
                            onClick={async () => {
                              await apiFetch(`/admin/inquiries/contact/${c.id}`, {
                                method: 'PATCH',
                                body: JSON.stringify({
                                  status: c.status === 'Open' ? 'Resolved' : 'Open'
                                })
                              });
                              loadAdminData();
                            }}
                            className={`text-xs font-bold px-3 py-1 rounded-full cursor-pointer ${
                              c.status === 'Resolved'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {c.status}
                          </button>
                        </div>
                        <p className="text-xs text-gray-600">{c.message}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ADD / EDIT SERVICE MODAL */}
      {svcModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleSaveService}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-3 max-h-[90vh] overflow-y-auto shadow-2xl"
          >
            <h3 className="text-lg font-bold text-[#121014]">
              {svcModal === 'new' ? 'Add New Service' : 'Edit Service'}
            </h3>

            <select
              required
              value={svcForm.category_id}
              onChange={(e) => setSvcForm({ ...svcForm, category_id: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm bg-white"
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              required
              placeholder="Service Name"
              value={svcForm.name}
              onChange={(e) => setSvcForm({ ...svcForm, name: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
            />

            <textarea
              rows={2}
              placeholder="Description"
              value={svcForm.description}
              onChange={(e) => setSvcForm({ ...svcForm, description: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
            />

            <input
              type="text"
              placeholder="Inclusions (separate with | e.g. Cleansing|Steam|Mask)"
              value={svcForm.inclusions}
              onChange={(e) => setSvcForm({ ...svcForm, inclusions: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
            />

            <div className="grid grid-cols-3 gap-3">
              <input
                type="number"
                required
                placeholder="Original ₹"
                value={svcForm.original_price}
                onChange={(e) => setSvcForm({ ...svcForm, original_price: e.target.value })}
                className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
              />
              <input
                type="number"
                required
                placeholder="Offer Price ₹"
                value={svcForm.price}
                onChange={(e) => setSvcForm({ ...svcForm, price: e.target.value })}
                className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
              />
              <input
                type="number"
                required
                placeholder="Mins"
                value={svcForm.duration_mins}
                onChange={(e) => setSvcForm({ ...svcForm, duration_mins: e.target.value })}
                className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <select
                value={svcForm.service_mode}
                onChange={(e) => setSvcForm({ ...svcForm, service_mode: e.target.value })}
                className="px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white"
              >
                <option value="both">Home &amp; Salon</option>
                <option value="home">Home Only</option>
                <option value="salon">Salon Only</option>
              </select>
              <input
                type="text"
                placeholder="Badge (e.g. Bestseller)"
                value={svcForm.badge}
                onChange={(e) => setSvcForm({ ...svcForm, badge: e.target.value })}
                className="px-3 py-2 rounded-xl border border-gray-200 text-sm"
              />
            </div>

            <input
              type="url"
              placeholder="Image URL (optional)"
              value={svcForm.image}
              onChange={(e) => setSvcForm({ ...svcForm, image: e.target.value })}
              className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
            />

            <label className="flex items-center gap-2 text-xs font-semibold text-gray-700">
              <input
                type="checkbox"
                checked={svcForm.is_package}
                onChange={(e) => setSvcForm({ ...svcForm, is_package: e.target.checked })}
              />
              Mark as Value Package / Combo
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSvcModal(null)}
                className="px-4 py-2 rounded-full text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#7A132B] text-white px-5 py-2 rounded-full text-xs font-bold cursor-pointer"
              >
                Save Service
              </button>
            </div>
          </form>
        </div>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {pwModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <form
            onSubmit={handleChangePassword}
            className="bg-white rounded-3xl max-w-sm w-full p-6 space-y-3.5 shadow-2xl"
          >
            <h3 className="text-lg font-bold text-[#121014]">Change Admin Password</h3>
            <input
              type="password"
              required
              placeholder="Current Password"
              value={pwForm.currentPassword}
              onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
            />
            <input
              type="password"
              required
              minLength={6}
              placeholder="New Password (min 6 chars)"
              value={pwForm.newPassword}
              onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm"
            />
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPwModal(false)}
                className="px-4 py-2 rounded-full text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="bg-[#7A132B] text-white px-5 py-2 rounded-full text-xs font-bold cursor-pointer"
              >
                Update Password
              </button>
            </div>
          </form>
        </div>
      )}

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-5 py-3 rounded-full text-xs font-bold shadow-xl text-white ${
            toast.type === 'error' ? 'bg-red-600' : 'bg-[#121014]'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
