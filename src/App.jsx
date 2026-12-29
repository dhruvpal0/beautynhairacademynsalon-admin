import { useEffect, useRef, useState } from 'react';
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
  KeyRound,
  Upload,
  Video,
  Eye,
  UserCheck,
  BarChart3,
  Loader2,
  Package,
  Briefcase,
  FileText,
  Star,
  Layers
} from 'lucide-react';
import { apiFetch, uploadMedia } from './api/client';
import ServiceEditorPage from './components/ServiceEditorPage';
import PackageEditorPage from './components/PackageEditorPage';
import CategoriesManager from './components/CategoriesManager';
import BeauticiansManager from './components/BeauticiansManager';
import UsersManager from './components/UsersManager';
import { EMPTY_RICH_DETAILS } from './components/ServiceRichDetailsEditor';

function parseUrlListSafe(raw) {
  if (Array.isArray(raw)) return raw.filter(Boolean);
  if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.filter(Boolean);
    } catch {
      return raw
        .split(/[\n,|]+/)
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function parseRichDetailsSafe(raw) {
  let obj = raw;
  if (typeof raw === 'string' && raw.trim()) {
    try {
      obj = JSON.parse(raw);
    } catch {
      obj = {};
    }
  }
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) obj = {};
  return { ...EMPTY_RICH_DETAILS, ...obj };
}

function buildFormFromService(target, extra = {}) {
  return createServiceFormState({
    category_id: target.category_id,
    subcategory_id: target.subcategory_id || '',
    name: target.name,
    description: target.description || '',
    inclusions: target.inclusions || '',
    duration_mins: target.duration_mins,
    original_price: target.original_price,
    price: target.price,
    rating: target.rating ?? 4.8,
    image: target.image || '',
    video_url: target.video_url || '',
    gallery_images: parseUrlListSafe(target.gallery_images),
    gallery_videos: parseUrlListSafe(target.gallery_videos),
    rich_details: parseRichDetailsSafe(target.rich_details),
    badge: target.badge || '',
    service_mode: target.service_mode,
    is_package: Boolean(target.is_package),
    ...extra
  });
}

function createServiceFormState(overrides = {}) {
  return {
    category_id: '',
    subcategory_id: '',
    name: '',
    description: '',
    inclusions: '',
    duration_mins: 45,
    original_price: '',
    price: '',
    rating: 4.8,
    image: '',
    video_url: '',
    gallery_images: [],
    gallery_videos: [],
    rich_details: { ...EMPTY_RICH_DETAILS },
    badge: '',
    service_mode: 'both',
    is_package: false,
    ...overrides
  };
}

const BOOKING_STATUSES = ['Pending', 'Confirmed', 'Assigned', 'Completed', 'Cancelled'];

function parseAdminRoute(pathname) {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  if (clean === '/bookings') return { tab: 'bookings', serviceMode: null, editId: null };
  if (clean === '/categories') return { tab: 'categories', serviceMode: null, editId: null };
  if (clean === '/services/new') return { tab: 'services', serviceMode: 'new', editId: null };
  const editMatch = clean.match(/^\/services\/(\d+)\/edit$/);
  if (editMatch) return { tab: 'services', serviceMode: 'edit', editId: Number(editMatch[1]) };
  if (clean === '/services') return { tab: 'services', serviceMode: null, editId: null };
  if (clean === '/packages/new') return { tab: 'packages', serviceMode: 'new', editId: null };
  const pkgEditMatch = clean.match(/^\/packages\/(\d+)\/edit$/);
  if (pkgEditMatch) return { tab: 'packages', serviceMode: 'edit', editId: Number(pkgEditMatch[1]) };
  if (clean === '/packages') return { tab: 'packages', serviceMode: null, editId: null };
  if (clean === '/beauticians') return { tab: 'beauticians', serviceMode: null, editId: null };
  if (clean === '/users') return { tab: 'users', serviceMode: null, editId: null };
  if (clean === '/coupons') return { tab: 'coupons', serviceMode: null, editId: null };
  if (clean === '/careers') return { tab: 'careers', serviceMode: null, editId: null };
  if (clean === '/reviews') return { tab: 'reviews', serviceMode: null, editId: null };
  if (clean === '/inquiries') return { tab: 'inquiries', serviceMode: null, editId: null };
  return { tab: 'overview', serviceMode: null, editId: null };
}

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('bnh_admin_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [routePath, setRoutePath] = useState(() => window.location.pathname || '/overview');
  const route = parseAdminRoute(routePath);
  const tab = route.tab;

  function navigate(path) {
    if (window.location.pathname !== path) {
      window.history.pushState({}, '', path);
    }
    setRoutePath(path);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  useEffect(() => {
    const onPop = () => setRoutePath(window.location.pathname || '/overview');
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [toast, setToast] = useState(null);

  const [stats, setStats] = useState(null);
  const [visitorStats, setVisitorStats] = useState(null);
  const [visitorRange, setVisitorRange] = useState('daily');
  const [bookings, setBookings] = useState([]);
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [beauticians, setBeauticians] = useState([]);
  const [coupons, setCoupons] = useState([]);
  const [editingCouponId, setEditingCouponId] = useState(null);
  const [couponUsageModal, setCouponUsageModal] = useState(null);
  const [inquiries, setInquiries] = useState({ partners: [], contacts: [] });
  const [reviews, setReviews] = useState([]);
  const [usersData, setUsersData] = useState({ users: [], recentLogins: [], summary: {} });
  const [reviewSearch, setReviewSearch] = useState('');
  const [editingReviewId, setEditingReviewId] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    service_id: '',
    author_name: '',
    rating: 5,
    comment: '',
    is_featured: true
  });
  const [careersData, setCareersData] = useState({ vacancies: [], applications: [] });
  const [editingVacancyId, setEditingVacancyId] = useState(null);
  const [vacancyForm, setVacancyForm] = useState({
    title: '',
    department: 'Salon & Beauty',
    location: 'Mayur Vihar Phase 1, New Delhi',
    job_type: 'Full-Time',
    experience: '1-3 Years',
    salary_range: '',
    description: ''
  });
  const [statusFilter, setStatusFilter] = useState('All');
  const [bookingSearch, setBookingSearch] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [serviceCatFilter, setServiceCatFilter] = useState('All');
  const [serviceSubFilter, setServiceSubFilter] = useState('All');
  const [refreshing, setRefreshing] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [loggingIn, setLoggingIn] = useState(false);
  const [savingService, setSavingService] = useState(false);
  const [syncingRateCard, setSyncingRateCard] = useState(false);
  const [busyAction, setBusyAction] = useState('');
  const [pwModal, setPwModal] = useState(false);
  const [pwForm, setPwForm] = useState({ currentPassword: '', newPassword: '' });
  const [pricingForm, setPricingForm] = useState({
    hygiene_kit_fee: 69,
    platform_tax_fee: 125
  });

  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [uploadingField, setUploadingField] = useState(null);
  const hydratedEditKeyRef = useRef('');
  const formDirtyRef = useRef(false);
  const [svcForm, setSvcForm] = useState(() => createServiceFormState());

  function updateSvcForm(next) {
    formDirtyRef.current = true;
    setSvcForm(next);
  }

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
    max_discount: 500,
    is_public: true,
    allowed_phone: '',
    max_uses_per_user: 0,
    max_total_uses: 0,
    expires_at: '',
    description: ''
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
    setLoadingData(true);
    try {
      const [sRes, vRes, bRes, svRes, cRes, btRes, cpRes, inqRes, carRes, revRes, prRes, uRes] = await Promise.all([
        apiFetch('/admin/stats'),
        apiFetch('/admin/visitors').catch(() => null),
        apiFetch(`/admin/bookings?status=${statusFilter}`),
        apiFetch('/admin/services'),
        apiFetch('/admin/categories'),
        apiFetch('/admin/beauticians'),
        apiFetch('/admin/coupons'),
        apiFetch('/admin/inquiries'),
        apiFetch('/admin/careers').catch(() => ({ vacancies: [], applications: [] })),
        apiFetch('/admin/reviews').catch(() => ({ reviews: [] })),
        apiFetch('/admin/settings/pricing').catch(() => null),
        apiFetch('/admin/users').catch(() => ({ users: [], recentLogins: [], summary: {} }))
      ]);
      setStats(sRes.stats);
      setVisitorStats(vRes);
      setBookings(bRes.bookings || []);
      setServices(svRes.services || []);
      setCategories(cRes.categories || []);
      setBeauticians(btRes.beauticians || []);
      setCoupons(cpRes.coupons || []);
      setInquiries(inqRes || { partners: [], contacts: [] });
      setCareersData(carRes || { vacancies: [], applications: [] });
      setReviews(revRes?.reviews || []);
      setUsersData(uRes || { users: [], recentLogins: [], summary: {} });
      if (prRes && typeof prRes.hygiene_kit_fee === 'number') {
        setPricingForm({
          hygiene_kit_fee: prRes.hygiene_kit_fee,
          platform_tax_fee: Number(prRes.platform_tax_fee ?? 125)
        });
      }
    } catch (err) {
      if (/401|unauthorized|expired|invalid token|authentication required/i.test(err.message || '')) {
        handleLogout();
        showToast('Session expired. Please sign in again.', 'error');
      } else {
        showToast(err.message, 'error');
      }
    } finally {
      setLoadingData(false);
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
    setLoggingIn(true);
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
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleSavePricingFees(e) {
    e.preventDefault();
    const hygiene = Number(pricingForm.hygiene_kit_fee);
    const platform = Number(pricingForm.platform_tax_fee);
    if (!Number.isFinite(hygiene) || hygiene < 0 || !Number.isFinite(platform) || platform < 0) {
      showToast('Fees must be valid non-negative numbers', 'error');
      return;
    }
    setBusyAction('pricing-save');
    try {
      const updated = await apiFetch('/admin/settings/pricing', {
        method: 'PUT',
        body: JSON.stringify({
          hygiene_kit_fee: Math.round(hygiene),
          platform_tax_fee: Math.round(platform)
        })
      });
      setPricingForm({
        hygiene_kit_fee: updated.hygiene_kit_fee,
        platform_tax_fee: updated.platform_tax_fee
      });
      showToast(
        `Checkout fees updated: Hygiene Kit ₹${updated.hygiene_kit_fee}, Platform Taxes & Fee ₹${updated.platform_tax_fee}`
      );
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyAction('');
    }
  }

  async function handleChangePassword(e) {
    e.preventDefault();
    setBusyAction('pw-save');
    try {
      await apiFetch('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(pwForm)
      });
      setPwModal(false);
      setPwForm({ currentPassword: '', newPassword: '' });
      showToast('Admin password updated successfully');
    } catch (err) {
      if (/401|unauthorized|expired|invalid token|authentication required/i.test(err.message || '')) {
        handleLogout();
        showToast('Session expired. Please sign in again.', 'error');
      } else {
        showToast(err.message, 'error');
      }
    } finally {
      setBusyAction('');
    }
  }

  async function updateBooking(id, patch) {
    setBusyAction(`booking-${id}`);
    try {
      await apiFetch(`/admin/bookings/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch)
      });
      showToast('Booking updated');
      loadAdminData();
    } catch (err) {
      if (/401|unauthorized|expired|invalid token|authentication required/i.test(err.message || '')) {
        handleLogout();
        showToast('Session expired. Please sign in again.', 'error');
      } else {
        showToast(err.message, 'error');
      }
    } finally {
      setBusyAction('');
    }
  }

  useEffect(() => {
    const isEditRoute =
      (route.tab === 'services' || route.tab === 'packages') &&
      route.serviceMode === 'edit' &&
      route.editId;
    if (!isEditRoute) {
      hydratedEditKeyRef.current = '';
      formDirtyRef.current = false;
      return;
    }

    const editKey = `${route.tab}:${route.editId}`;
    if (hydratedEditKeyRef.current === editKey) return;

    const target = services.find((s) => Number(s.id) === Number(route.editId));
    if (target) {
      formDirtyRef.current = false;
      setSvcForm(buildFormFromService(target));
      hydratedEditKeyRef.current = editKey;
    } else if (isAdmin) {
      apiFetch(`/admin/services/${route.editId}`)
        .then((res) => {
          if (res?.service && hydratedEditKeyRef.current !== editKey && !formDirtyRef.current) {
            setSvcForm(buildFormFromService(res.service));
            hydratedEditKeyRef.current = editKey;
          }
        })
        .catch(() => {});
    }
  }, [isAdmin, route.tab, route.serviceMode, route.editId, services]);

  function openNewServiceModal() {
    hydratedEditKeyRef.current = '';
    formDirtyRef.current = false;
    const activeCat =
      (serviceCatFilter !== 'All' && categories.find((c) => c.slug === serviceCatFilter)) ||
      categories[0];
    const activeSub =
      (serviceSubFilter !== 'All' &&
        activeCat?.subcategories?.find((s) => s.slug === serviceSubFilter)) ||
      activeCat?.subcategories?.[0];

    setSvcForm(
      createServiceFormState({
        category_id: activeCat?.id || '',
        subcategory_id: activeSub?.id || ''
      })
    );
    navigate('/services/new');
  }

  function openNewServiceIn(catId, subId = '') {
    hydratedEditKeyRef.current = '';
    formDirtyRef.current = false;
    const targetCat = categories.find((c) => String(c.id) === String(catId)) || categories[0];
    const targetSub =
      (subId && targetCat?.subcategories?.find((s) => String(s.id) === String(subId))) ||
      targetCat?.subcategories?.[0];

    setSvcForm(
      createServiceFormState({
        category_id: targetCat?.id || '',
        subcategory_id: targetSub?.id || ''
      })
    );
    navigate('/services/new');
  }

  function openEditServiceModal(svc) {
    hydratedEditKeyRef.current = `services:${svc.id}`;
    formDirtyRef.current = false;
    setSvcForm(buildFormFromService(svc));
    navigate(`/services/${svc.id}/edit`);
    apiFetch(`/admin/services/${svc.id}`)
      .then((res) => {
        if (
          res?.service &&
          hydratedEditKeyRef.current === `services:${svc.id}` &&
          !formDirtyRef.current
        ) {
          setServices((prev) =>
            prev.map((item) => (Number(item.id) === Number(res.service.id) ? res.service : item))
          );
          setSvcForm(buildFormFromService(res.service));
        }
      })
      .catch(() => {});
  }

  function openNewPackageModal() {
    hydratedEditKeyRef.current = '';
    formDirtyRef.current = false;
    setSvcForm(
      createServiceFormState({
        category_id: categories[0]?.id || '',
        subcategory_id: categories[0]?.subcategories?.[0]?.id || '',
        duration_mins: 90,
        badge: 'Value Combo',
        is_package: true
      })
    );
    navigate('/packages/new');
  }

  function openEditPackageModal(pkg) {
    hydratedEditKeyRef.current = `packages:${pkg.id}`;
    formDirtyRef.current = false;
    setSvcForm(
      buildFormFromService(pkg, {
        badge: pkg.badge || 'Value Combo',
        is_package: true
      })
    );
    navigate(`/packages/${pkg.id}/edit`);
    apiFetch(`/admin/services/${pkg.id}`)
      .then((res) => {
        if (
          res?.service &&
          hydratedEditKeyRef.current === `packages:${pkg.id}` &&
          !formDirtyRef.current
        ) {
          setServices((prev) =>
            prev.map((item) => (Number(item.id) === Number(res.service.id) ? res.service : item))
          );
          setSvcForm(
            buildFormFromService(res.service, {
              badge: res.service.badge || 'Value Combo',
              is_package: true
            })
          );
        }
      })
      .catch(() => {});
  }

  async function uploadSingleMediaUrl(file, key = 'file') {
    if (!file) return null;
    setUploadingField(key);
    try {
      const res = await uploadMedia(file);
      showToast(
        file.type?.startsWith('video/')
          ? 'Video uploaded to Cloudinary!'
          : 'Image uploaded to Cloudinary!'
      );
      return res.url;
    } catch (err) {
      if (/401|unauthorized|expired|invalid token|authentication required/i.test(err.message || '')) {
        handleLogout();
        showToast('Session expired. Please sign in again.', 'error');
      } else {
        showToast(err.message, 'error');
      }
      return null;
    } finally {
      setUploadingField(null);
    }
  }

  async function handleGenerateFaqsForForm() {
    setUploadingField('generate_faqs');
    try {
      const res = await apiFetch('/admin/services/generate-faqs', {
        method: 'POST',
        body: JSON.stringify({
          category_id: svcForm.category_id,
          subcategory_id: svcForm.subcategory_id,
          name: svcForm.name,
          duration_mins: svcForm.duration_mins,
          service_mode: svcForm.service_mode,
          inclusions: svcForm.inclusions,
          is_package: svcForm.is_package
        })
      });
      setSvcForm((prev) => ({
        ...prev,
        rich_details: {
          ...EMPTY_RICH_DETAILS,
          ...(prev.rich_details || {}),
          faqs: res.faqs || []
        }
      }));
      showToast('Generated 5 tailored FAQs for this service!');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setUploadingField(null);
    }
  }

  async function handleFileUpload(e, field) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    try {
      const res = await uploadMedia(file);
      setSvcForm((prev) => ({ ...prev, [field]: res.url }));
      showToast(
        field === 'video_url'
          ? 'Video uploaded to Cloudinary!'
          : 'Image uploaded to Cloudinary!'
      );
    } catch (err) {
      if (/401|unauthorized|expired|invalid token|authentication required/i.test(err.message || '')) {
        handleLogout();
        showToast('Session expired. Please sign in again.', 'error');
      } else {
        showToast(err.message, 'error');
      }
    } finally {
      setUploadingField(null);
      e.target.value = '';
    }
  }

  async function handleSaveService(e) {
    e.preventDefault();
    setSavingService(true);
    const isPkgTab = route.tab === 'packages';
    const payload = isPkgTab ? { ...svcForm, is_package: true } : svcForm;
    try {
      if (route.serviceMode === 'new') {
        const res = await apiFetch('/admin/services', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        if (res?.service) {
          setServices((prev) => [res.service, ...prev]);
        }
        showToast(isPkgTab ? 'Package created' : 'Service created');
      } else {
        const res = await apiFetch(`/admin/services/${route.editId}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        if (res?.service) {
          setServices((prev) =>
            prev.map((item) => (Number(item.id) === Number(res.service.id) ? res.service : item))
          );
        }
        showToast(isPkgTab ? 'Package updated' : 'Service updated');
      }
      hydratedEditKeyRef.current = '';
      navigate(isPkgTab ? '/packages' : '/services');
      loadAdminData();
    } catch (err) {
      if (/401|unauthorized|expired|invalid token|authentication required/i.test(err.message || '')) {
        handleLogout();
        showToast('Session expired. Please sign in again.', 'error');
      } else {
        showToast(err.message, 'error');
      }
    } finally {
      setSavingService(false);
    }
  }

  async function toggleServiceActive(svc) {
    setBusyAction(`svc-toggle-${svc.id}`);
    try {
      await apiFetch(`/admin/services/${svc.id}`, {
        method: 'PUT',
        body: JSON.stringify({ is_active: !svc.is_active })
      });
      await loadAdminData();
    } finally {
      setBusyAction('');
    }
  }

  async function deleteService(id) {
    if (!confirm('Delete this service permanently?')) return;
    setBusyAction(`svc-del-${id}`);
    try {
      await apiFetch(`/admin/services/${id}`, { method: 'DELETE' });
      showToast('Service deleted');
      await loadAdminData();
    } finally {
      setBusyAction('');
    }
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
    setBusyAction('coupon-save');
    try {
      if (editingCouponId) {
        await apiFetch(`/admin/coupons/${editingCouponId}`, {
          method: 'PUT',
          body: JSON.stringify(couponForm)
        });
        showToast('Coupon updated');
      } else {
        await apiFetch('/admin/coupons', {
          method: 'POST',
          body: JSON.stringify(couponForm)
        });
        showToast('Coupon created');
      }
      setEditingCouponId(null);
      setCouponForm({
        code: '',
        discount_type: 'percent',
        discount_value: 20,
        min_order: 500,
        max_discount: 500,
        is_public: true,
        allowed_phone: '',
        max_uses_per_user: 0,
        max_total_uses: 0,
        expires_at: '',
        description: ''
      });
      loadAdminData();
    } catch (err) {
      if (/401|unauthorized|expired|invalid token|authentication required/i.test(err.message || '')) {
        handleLogout();
        showToast('Session expired. Please sign in again.', 'error');
      } else {
        showToast(err.message, 'error');
      }
    } finally {
      setBusyAction('');
    }
  }

  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'users', label: 'Users List', icon: UserCheck },
    { id: 'bookings', label: 'Bookings', icon: CalendarCheck },
    { id: 'categories', label: 'Categories', icon: Layers },
    { id: 'services', label: 'Services', icon: Scissors },
    { id: 'packages', label: 'Packages & Combos', icon: Package },
    { id: 'beauticians', label: 'Beauticians', icon: Users },
    { id: 'coupons', label: 'Promo Coupons', icon: Tag },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'careers', label: 'Careers & Jobs', icon: Briefcase },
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
              Dedicated Management Console for B&amp;H Beauty &amp; Hair Salon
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
              disabled={loggingIn}
              className="w-full bg-[#121014] hover:bg-[#7A132B] disabled:opacity-60 text-[#F5D06B] hover:text-white font-bold py-3 rounded-full text-sm transition cursor-pointer flex items-center justify-center gap-2"
            >
              {loggingIn && <Loader2 className="w-4 h-4 animate-spin" />}
              {loggingIn ? 'Signing In...' : 'Sign In to Admin Portal'}
            </button>
          </form>
        </div>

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
      <aside className="hidden lg:flex lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto w-64 bg-[#121014] text-white flex-col justify-between p-5 shrink-0 border-r border-[#D4AF37]/20">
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
                onClick={() => navigate(`/${item.id}`)}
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
                  navigate(`/${item.id}`);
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
          {loadingData && (
            <div className="bg-amber-50 border border-amber-200/80 text-amber-900 px-4 py-2.5 rounded-2xl flex items-center gap-2.5 text-xs font-bold shadow-2xs">
              <Loader2 className="w-4 h-4 animate-spin text-[#7A132B]" />
              Loading latest data from server...
            </div>
          )}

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

              {/* Visitor Analytics KPI Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500">Today&apos;s Total Visits</p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-[#7A132B] mt-1.5">
                      {(visitorStats?.today?.totalVisits ?? stats.todayVisits ?? 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-rose-50 text-[#7A132B] flex items-center justify-center">
                    <Eye className="w-5 h-5" />
                  </span>
                </div>
                <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500">Today&apos;s Unique Visitors</p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-amber-600 mt-1.5">
                      {(visitorStats?.today?.uniqueVisitors ?? stats.todayUniqueVisitors ?? 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
                    <UserCheck className="w-5 h-5" />
                  </span>
                </div>
                <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500">30-Day Total Visits</p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-[#121014] mt-1.5">
                      {(visitorStats?.summary?.totalVisits30d ?? 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-stone-100 text-[#121014] flex items-center justify-center">
                    <BarChart3 className="w-5 h-5" />
                  </span>
                </div>
                <div className="bg-white rounded-2xl border border-stone-200 p-5 shadow-2xs flex items-center justify-between">
                  <div>
                    <p className="text-xs font-semibold text-gray-500">30-Day Unique Visitors</p>
                    <p className="text-2xl sm:text-3xl font-extrabold text-indigo-600 mt-1.5">
                      {(visitorStats?.summary?.uniqueVisitors30d ?? 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <span className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Users className="w-5 h-5" />
                  </span>
                </div>
              </div>

              {/* Daily / Weekly / Monthly Visitor Graphs */}
              {(() => {
                const series =
                  visitorRange === 'weekly'
                    ? visitorStats?.weekly || []
                    : visitorRange === 'monthly'
                      ? visitorStats?.monthly || []
                      : visitorStats?.daily || [];
                const maxVal = Math.max(
                  1,
                  ...series.map((item) => Math.max(item.total_visits || 0, item.unique_visitors || 0))
                );

                return (
                  <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-2xs space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h3 className="font-bold text-[#121014] flex items-center gap-2">
                          <BarChart3 className="w-4 h-4 text-[#7A132B]" />
                          Website Traffic &amp; Visitor Analytics
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          Daily, weekly, and monthly total visits vs unique visitors
                        </p>
                      </div>

                      <div className="flex items-center gap-4 flex-wrap">
                        <div className="flex items-center gap-3 text-xs font-semibold">
                          <span className="flex items-center gap-1.5 text-gray-700">
                            <span className="w-2.5 h-2.5 rounded-sm bg-[#7A132B] inline-block" />
                            Total Visits
                          </span>
                          <span className="flex items-center gap-1.5 text-gray-700">
                            <span className="w-2.5 h-2.5 rounded-sm bg-amber-500 inline-block" />
                            Unique Visitors
                          </span>
                        </div>

                        <div className="inline-flex bg-stone-100 rounded-full p-1">
                          {[
                            { id: 'daily', label: 'Daily (14D)' },
                            { id: 'weekly', label: 'Weekly (8W)' },
                            { id: 'monthly', label: 'Monthly (6M)' }
                          ].map((r) => (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => setVisitorRange(r.id)}
                              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                                visitorRange === r.id
                                  ? 'bg-[#7A132B] text-white shadow-2xs'
                                  : 'text-gray-600 hover:text-[#121014]'
                              }`}
                            >
                              {r.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    {series.length === 0 ? (
                      <div className="h-52 flex items-center justify-center text-xs text-gray-400">
                        Loading visitor chart...
                      </div>
                    ) : (
                      <div className="overflow-x-auto pb-2">
                        <div className="min-w-[560px] h-56 flex items-end gap-2 sm:gap-3 pt-6 border-b border-stone-200 px-2">
                          {series.map((item, idx) => {
                            const totalPct = Math.round(((item.total_visits || 0) / maxVal) * 100);
                            const uniquePct = Math.round(((item.unique_visitors || 0) / maxVal) * 100);
                            return (
                              <div
                                key={`${item.label}-${idx}`}
                                className="flex-1 flex flex-col items-center gap-1.5 group relative"
                                title={`${item.label}: ${item.total_visits} visits, ${item.unique_visitors} unique`}
                              >
                                <div className="opacity-0 group-hover:opacity-100 transition-opacity absolute -top-6 bg-[#121014] text-white text-[10px] font-bold px-2 py-0.5 rounded-md whitespace-nowrap z-10 pointer-events-none">
                                  {item.total_visits} / {item.unique_visitors} uniq
                                </div>
                                <div className="w-full h-40 flex items-end justify-center gap-1">
                                  <div
                                    style={{ height: `${Math.max(item.total_visits > 0 ? 6 : 2, totalPct)}%` }}
                                    className={`w-3 sm:w-4 rounded-t-md transition-all ${
                                      item.total_visits > 0 ? 'bg-[#7A132B]' : 'bg-stone-200'
                                    }`}
                                  />
                                  <div
                                    style={{ height: `${Math.max(item.unique_visitors > 0 ? 6 : 2, uniquePct)}%` }}
                                    className={`w-3 sm:w-4 rounded-t-md transition-all ${
                                      item.unique_visitors > 0 ? 'bg-amber-500' : 'bg-stone-200'
                                    }`}
                                  />
                                </div>
                                <span className="text-[10px] font-semibold text-gray-500 whitespace-nowrap">
                                  {item.label}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Checkout Fees & Taxes Settings */}
              <div className="bg-white rounded-3xl border border-stone-200 p-6 shadow-2xs">
                <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
                  <div>
                    <h3 className="font-bold text-[#121014] flex items-center gap-2">
                      <IndianRupee className="w-4 h-4 text-[#7A132B]" />
                      Checkout Fees &amp; Taxes Settings
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Applied automatically on top of Item Cost at checkout &amp; Razorpay payment. Set to 0 to make any fee FREE.
                    </p>
                  </div>
                  <span className="text-[11px] font-bold bg-rose-50 text-[#7A132B] px-3 py-1 rounded-full">
                    Extra per order: ₹
                    {Math.max(0, Number(pricingForm.hygiene_kit_fee || 0)) +
                      Math.max(0, Number(pricingForm.platform_tax_fee || 0))}
                  </span>
                </div>

                <form
                  onSubmit={handleSavePricingFees}
                  className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
                >
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Single-Use Hygiene Kit (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={pricingForm.hygiene_kit_fee}
                      onChange={(e) =>
                        setPricingForm((prev) => ({ ...prev, hygiene_kit_fee: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold focus:outline-none focus:border-[#7A132B]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-700 mb-1.5">
                      Platform Taxes &amp; Fee (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      required
                      value={pricingForm.platform_tax_fee}
                      onChange={(e) =>
                        setPricingForm((prev) => ({ ...prev, platform_tax_fee: e.target.value }))
                      }
                      className="w-full px-3.5 py-2.5 rounded-xl border border-stone-200 text-sm font-semibold focus:outline-none focus:border-[#7A132B]"
                    />
                  </div>
                  <div>
                    <button
                      type="submit"
                      disabled={busyAction === 'pricing-save'}
                      className="w-full bg-[#7A132B] hover:bg-rose-800 disabled:opacity-60 text-white font-bold px-5 py-2.5 rounded-xl text-sm transition cursor-pointer inline-flex items-center justify-center gap-2"
                    >
                      {busyAction === 'pricing-save' && (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      )}
                      {busyAction === 'pricing-save' ? 'Saving...' : 'Save Fee Settings'}
                    </button>
                  </div>
                </form>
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
                          <td className="py-3 font-bold">
                            ₹{b.total}
                            <span className="block text-[10px] font-normal text-gray-400">
                              Item ₹{b.subtotal}
                              {Number(b.hygiene_kit_fee || 0) > 0
                                ? ` + Kit ₹${b.hygiene_kit_fee}`
                                : ''}
                              {Number(b.platform_tax_fee || 0) > 0
                                ? ` + Tax ₹${b.platform_tax_fee}`
                                : ''}
                              {Number(b.discount || 0) > 0 ? ` - ₹${b.discount}` : ''}
                            </span>
                          </td>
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
                        <td className="py-3 font-bold whitespace-nowrap">
                          ₹{b.total}
                          <span className="block text-[10px] font-normal text-gray-500">
                            Item ₹{b.subtotal}
                            {Number(b.discount || 0) > 0 ? ` • Disc -₹${b.discount}` : ''}
                          </span>
                          {(Number(b.hygiene_kit_fee || 0) > 0 ||
                            Number(b.platform_tax_fee || 0) > 0) && (
                            <span className="block text-[10px] font-normal text-gray-400">
                              Kit ₹{Number(b.hygiene_kit_fee || 0)} • Tax/Fee ₹
                              {Number(b.platform_tax_fee || 0)}
                            </span>
                          )}
                          <span className="block text-[10px] font-semibold text-[#7A132B]">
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
                                {bt.name} ({bt.categories?.length ? bt.categories.join(', ') : bt.specialty}
                                {Number(bt.is_available) === 0 ? ' • Busy' : ''})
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

          {/* CATEGORIES & SUBCATEGORIES TAB */}
          {tab === 'categories' && (
            <CategoriesManager
              categories={categories}
              services={services}
              showToast={showToast}
              onRefresh={loadAdminData}
              onCreateServiceIn={openNewServiceIn}
              onEditService={openEditServiceModal}
              onDeleteService={deleteService}
              onToggleServiceActive={toggleServiceActive}
            />
          )}

          {/* SERVICES TAB */}
          {tab === 'services' && route.serviceMode && (
            <ServiceEditorPage
              mode={route.serviceMode}
              svcForm={svcForm}
              setSvcForm={updateSvcForm}
              categories={categories}
              uploadingField={uploadingField}
              saving={savingService}
              onUploadSingle={uploadSingleMediaUrl}
              onGenerateFaqs={handleGenerateFaqsForForm}
              onSubmit={handleSaveService}
              onCancel={() => navigate('/services')}
            />
          )}

          {tab === 'services' && !route.serviceMode && (() => {
            const activeCat = categories.find((c) => c.slug === serviceCatFilter);
            const activeSubs = activeCat?.subcategories || [];
            const filteredServices = services.filter((svc) => {
              if (serviceCatFilter !== 'All' && svc.category_slug !== serviceCatFilter) {
                return false;
              }
              if (serviceSubFilter !== 'All' && svc.subcategory_slug !== serviceSubFilter) {
                return false;
              }
              if (serviceSearch.trim()) {
                const q = serviceSearch.toLowerCase();
                return (
                  svc.name.toLowerCase().includes(q) ||
                  (svc.category_name || '').toLowerCase().includes(q) ||
                  (svc.subcategory_name || '').toLowerCase().includes(q)
                );
              }
              return true;
            });

            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#121014]">
                      Services &amp; Packages ({filteredServices.length})
                    </h2>
                    <p className="text-xs text-gray-500">
                      Browse by category &amp; subcategory, or add a new service in the selected section.
                    </p>
                  </div>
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
                    <button
                      disabled={syncingRateCard}
                      onClick={async () => {
                        if (!confirm('Sync official rate card (all categories, subcategories & 161 services)?')) return;
                        setSyncingRateCard(true);
                        try {
                          const res = await apiFetch('/admin/import-rate-card', { method: 'POST' });
                          showToast(`Synced ${res.services} services across ${res.categories} categories`);
                          await loadAdminData();
                        } catch (err) {
                          showToast(err.message, 'error');
                        } finally {
                          setSyncingRateCard(false);
                        }
                      }}
                      className="bg-white border border-stone-200 hover:border-[#7A132B] disabled:opacity-60 text-[#121014] text-xs font-bold px-4 py-2.5 rounded-full cursor-pointer transition inline-flex items-center gap-1.5"
                    >
                      {syncingRateCard && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      {syncingRateCard ? 'Syncing...' : 'Sync Official Rate Card'}
                    </button>
                    <button
                      onClick={openNewServiceModal}
                      className="bg-[#7A132B] hover:bg-[#121014] text-white text-xs font-bold px-4 py-2.5 rounded-full flex items-center gap-1.5 cursor-pointer transition"
                    >
                      <Plus className="w-4 h-4" />
                      {activeCat ? `Add in ${activeCat.name}` : 'Add Service'}
                    </button>
                  </div>
                </div>

                {/* Main Category Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                  <button
                    type="button"
                    onClick={() => {
                      setServiceCatFilter('All');
                      setServiceSubFilter('All');
                    }}
                    className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                      serviceCatFilter === 'All'
                        ? 'bg-[#7A132B] text-white border-[#7A132B] shadow-xs'
                        : 'bg-white text-gray-700 border-stone-200 hover:border-[#7A132B]'
                    }`}
                  >
                    All ({services.length})
                  </button>
                  {categories.map((c) => {
                    const count = services.filter((s) => s.category_slug === c.slug).length;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setServiceCatFilter(c.slug);
                          setServiceSubFilter('All');
                        }}
                        className={`shrink-0 px-4 py-2 rounded-full text-xs font-bold border transition cursor-pointer ${
                          serviceCatFilter === c.slug
                            ? 'bg-[#7A132B] text-white border-[#7A132B] shadow-xs'
                            : 'bg-white text-gray-700 border-stone-200 hover:border-[#7A132B]'
                        }`}
                      >
                        {c.name} ({count})
                      </button>
                    );
                  })}
                </div>

                {/* Subcategory Pills */}
                {activeSubs.length > 0 && (
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <button
                      type="button"
                      onClick={() => setServiceSubFilter('All')}
                      className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                        serviceSubFilter === 'All'
                          ? 'bg-[#121014] text-white border-[#121014]'
                          : 'bg-rose-50/70 text-[#121014] border-rose-200/70 hover:border-[#7A132B]'
                      }`}
                    >
                      All {activeCat?.name}
                    </button>
                    {activeSubs.map((sub) => {
                      const subCount = services.filter(
                        (s) => s.category_slug === activeCat.slug && s.subcategory_slug === sub.slug
                      ).length;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setServiceSubFilter(sub.slug)}
                          className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer ${
                            serviceSubFilter === sub.slug
                              ? 'bg-[#121014] text-white border-[#121014]'
                              : 'bg-rose-50/70 text-[#121014] border-rose-200/70 hover:border-[#7A132B]'
                          }`}
                        >
                          {sub.name} ({subCount})
                        </button>
                      );
                    })}
                  </div>
                )}

                {loadingData && services.length === 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {[1, 2, 3, 4, 5, 6].map((n) => (
                      <div key={n} className="h-28 rounded-2xl bg-stone-200/60 animate-pulse" />
                    ))}
                  </div>
                ) : filteredServices.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center space-y-3">
                    <p className="text-sm font-bold text-[#121014]">
                      No services found in this category/subcategory yet.
                    </p>
                    <button
                      onClick={openNewServiceModal}
                      className="inline-flex items-center gap-1.5 bg-[#7A132B] text-white text-xs font-bold px-5 py-2.5 rounded-full cursor-pointer"
                    >
                      <Plus className="w-4 h-4" />
                      {activeCat ? `Add Service in ${activeCat.name}` : 'Add Service'}
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredServices.map((svc) => (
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
                          <p className="text-[10px] font-bold text-[#7A132B] uppercase truncate">
                            {svc.subcategory_name
                              ? `${svc.category_name} • ${svc.subcategory_name}`
                              : svc.category_name}
                            {(Number(svc.category_is_active ?? 1) === 0 ||
                              Number(svc.subcategory_is_active ?? 1) === 0) && (
                              <span className="ml-1.5 text-amber-700">(CATEGORY PAUSED)</span>
                            )}
                          </p>
                          <h4 className="font-bold text-sm text-[#121014] truncate">{svc.name}</h4>
                          <p className="text-xs text-gray-500 mt-0.5">
                            ₹{svc.price}{' '}
                            <span className="line-through text-gray-400">₹{svc.original_price}</span> •{' '}
                            {svc.duration_mins}m
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1 text-[10px] font-semibold">
                            <span className="bg-rose-50 text-[#7A132B] px-2 py-0.5 rounded-full">
                              {1 + parseUrlListSafe(svc.gallery_images).length} Photo
                              {1 + parseUrlListSafe(svc.gallery_images).length > 1 ? 's' : ''}
                            </span>
                            {(svc.video_url || parseUrlListSafe(svc.gallery_videos).length > 0) && (
                              <span className="bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full">
                                {(svc.video_url ? 1 : 0) + parseUrlListSafe(svc.gallery_videos).length} Video
                              </span>
                            )}
                            <span className="bg-stone-100 text-gray-700 px-2 py-0.5 rounded-full">
                              {(parseRichDetailsSafe(svc.rich_details).faqs || []).length}/5 FAQs
                            </span>
                          </div>
                          <div className="flex items-center gap-2 mt-2.5">
                            <button
                              onClick={() => openEditServiceModal(svc)}
                              className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                            <button
                              disabled={busyAction === `svc-toggle-${svc.id}`}
                              onClick={() => toggleServiceActive(svc)}
                              className="text-xs font-semibold text-gray-600 hover:underline disabled:opacity-50 cursor-pointer"
                            >
                              {busyAction === `svc-toggle-${svc.id}`
                                ? 'Updating...'
                                : svc.is_active
                                  ? 'Disable'
                                  : 'Enable'}
                            </button>
                            <button
                              disabled={busyAction === `svc-del-${svc.id}`}
                              onClick={() => deleteService(svc.id)}
                              className="text-xs font-semibold text-red-600 hover:underline flex items-center gap-1 ml-auto disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              {busyAction === `svc-del-${svc.id}` ? 'Deleting...' : ''}
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* PACKAGES TAB */}
          {tab === 'packages' && route.serviceMode && (
            <PackageEditorPage
              mode={route.serviceMode}
              pkgForm={svcForm}
              setPkgForm={updateSvcForm}
              categories={categories}
              allServices={services}
              uploadingField={uploadingField}
              saving={savingService}
              onUploadSingle={uploadSingleMediaUrl}
              onGenerateFaqs={handleGenerateFaqsForForm}
              onSubmit={handleSaveService}
              onCancel={() => navigate('/packages')}
            />
          )}

          {tab === 'packages' && !route.serviceMode && (() => {
            const packagesList = services.filter((s) => Boolean(s.is_package));
            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#121014]">
                      Value Packages &amp; Combos ({packagesList.length})
                    </h2>
                    <p className="text-xs text-gray-500">
                      Bundle multiple services together at a discounted combo price.
                    </p>
                  </div>
                  <button
                    onClick={openNewPackageModal}
                    className="bg-[#7A132B] hover:bg-[#121014] text-white text-xs font-bold px-5 py-2.5 rounded-full flex items-center gap-1.5 cursor-pointer transition"
                  >
                    <Plus className="w-4 h-4" /> Create Combo Package
                  </button>
                </div>

                {packagesList.length === 0 ? (
                  <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center space-y-3">
                    <Package className="w-10 h-10 text-[#7A132B] mx-auto" />
                    <p className="text-sm font-bold text-[#121014]">No packages created yet.</p>
                    <button
                      onClick={openNewPackageModal}
                      className="inline-flex items-center gap-1.5 bg-[#7A132B] text-white text-xs font-bold px-5 py-2.5 rounded-full cursor-pointer"
                    >
                      <Plus className="w-4 h-4" /> Create Your First Package
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {packagesList.map((pkg) => {
                      const savings = Math.max(0, (pkg.original_price || 0) - (pkg.price || 0));
                      const pct =
                        pkg.original_price > pkg.price
                          ? Math.round((savings / pkg.original_price) * 100)
                          : 0;
                      const steps = (pkg.inclusions || '').split('|').filter(Boolean);
                      return (
                        <div
                          key={pkg.id}
                          className={`bg-white rounded-2xl border p-4 space-y-3 ${
                            pkg.is_active ? 'border-stone-200' : 'border-gray-200 opacity-60'
                          }`}
                        >
                          <div className="flex gap-3">
                            <img
                              src={pkg.image}
                              alt={pkg.name}
                              className="w-20 h-20 rounded-xl object-cover shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                <span className="text-[10px] font-bold text-[#7A132B] uppercase truncate">
                                  {pkg.category_name}
                                </span>
                                {pct > 0 && (
                                  <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                                    Save {pct}%
                                  </span>
                                )}
                              </div>
                              <h4 className="font-bold text-sm text-[#121014] truncate mt-0.5">
                                {pkg.name}
                              </h4>
                              <p className="text-xs text-gray-500 mt-0.5">
                                <span className="font-extrabold text-[#121014]">₹{pkg.price}</span>{' '}
                                <span className="line-through text-gray-400">
                                  ₹{pkg.original_price}
                                </span>{' '}
                                • {pkg.duration_mins}m
                              </p>
                            </div>
                          </div>

                          {steps.length > 0 && (
                            <p className="text-[11px] text-gray-600 bg-stone-50 px-3 py-2 rounded-xl line-clamp-2">
                              Includes: {steps.join(' • ')}
                            </p>
                          )}

                          <div className="flex items-center gap-3 pt-1 border-t border-stone-100">
                            <button
                              onClick={() => openEditPackageModal(pkg)}
                              className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" /> Edit Package
                            </button>
                            <button
                              disabled={busyAction === `svc-toggle-${pkg.id}`}
                              onClick={() => toggleServiceActive(pkg)}
                              className="text-xs font-semibold text-gray-600 hover:underline disabled:opacity-50 cursor-pointer"
                            >
                              {busyAction === `svc-toggle-${pkg.id}`
                                ? 'Updating...'
                                : pkg.is_active
                                  ? 'Disable'
                                  : 'Enable'}
                            </button>
                            <button
                              disabled={busyAction === `svc-del-${pkg.id}`}
                              onClick={() => deleteService(pkg.id)}
                              className="text-xs font-semibold text-red-600 hover:underline flex items-center gap-1 ml-auto disabled:opacity-50 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* BEAUTICIANS TAB */}
          {tab === 'beauticians' && (
            <BeauticiansManager
              beauticians={beauticians}
              categories={categories}
              showToast={showToast}
              onRefresh={loadAdminData}
            />
          )}

          {/* COUPONS TAB */}
          {tab === 'coupons' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <form
                onSubmit={handleAddCoupon}
                className="bg-white rounded-3xl border border-stone-200 p-6 space-y-3 h-fit"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-[#121014]">
                    {editingCouponId ? 'Edit Promo Coupon' : 'Create Promo Coupon'}
                  </h3>
                  {editingCouponId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCouponId(null);
                        setCouponForm({
                          code: '',
                          discount_type: 'percent',
                          discount_value: 20,
                          min_order: 500,
                          max_discount: 500
                        });
                      }}
                      className="text-xs font-bold text-gray-500 hover:text-[#7A132B] cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-600">Coupon Code *</label>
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
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-600">Discount Type</label>
                  <select
                    value={couponForm.discount_type}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, discount_type: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm bg-white"
                  >
                    <option value="percent">Percentage (%)</option>
                    <option value="flat">Flat Amount (₹)</option>
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-gray-600">
                      Discount Value *
                    </label>
                    <input
                      type="number"
                      required
                      min="1"
                      placeholder="e.g. 20"
                      value={couponForm.discount_value}
                      onChange={(e) =>
                        setCouponForm({ ...couponForm, discount_value: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-gray-600">
                      Max Discount (₹)
                    </label>
                    <input
                      type="number"
                      min="0"
                      placeholder="e.g. 500"
                      value={couponForm.max_discount}
                      onChange={(e) =>
                        setCouponForm({ ...couponForm, max_discount: e.target.value })
                      }
                      className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-600">Minimum Order (₹) *</label>
                  <input
                    type="number"
                    required
                    min="0"
                    placeholder="e.g. 500"
                    value={couponForm.min_order}
                    onChange={(e) => setCouponForm({ ...couponForm, min_order: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-600">Visibility</label>
                  <select
                    value={couponForm.is_public ? 'public' : 'private'}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, is_public: e.target.value === 'public' })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm bg-white"
                  >
                    <option value="public">Public (Visible on Checkout)</option>
                    <option value="private">Private (Secret / VIP Code Only)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-600">
                    Specific Customer Mobile (Optional)
                  </label>
                  <input
                    type="tel"
                    placeholder="10-digit mobile (leave blank for all)"
                    value={couponForm.allowed_phone}
                    onChange={(e) =>
                      setCouponForm({ ...couponForm, allowed_phone: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-gray-600">Uses / User</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0 = Unlimited, 1 = 1-Time"
                      value={couponForm.max_uses_per_user}
                      onChange={(e) =>
                        setCouponForm({ ...couponForm, max_uses_per_user: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-gray-600">Total Uses Cap</label>
                    <input
                      type="number"
                      min="0"
                      placeholder="0 = Unlimited"
                      value={couponForm.max_total_uses}
                      onChange={(e) =>
                        setCouponForm({ ...couponForm, max_total_uses: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-600">
                    Expiry Date (Optional)
                  </label>
                  <input
                    type="date"
                    value={couponForm.expires_at}
                    onChange={(e) => setCouponForm({ ...couponForm, expires_at: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-600">
                    Offer Note (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Short Offer Note (optional)"
                    value={couponForm.description}
                    onChange={(e) => setCouponForm({ ...couponForm, description: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busyAction === 'coupon-save'}
                  className="w-full bg-[#7A132B] hover:bg-[#121014] disabled:opacity-60 text-white font-bold py-2.5 rounded-full text-sm cursor-pointer transition flex items-center justify-center gap-2"
                >
                  {busyAction === 'coupon-save' && <Loader2 className="w-4 h-4 animate-spin" />}
                  {busyAction === 'coupon-save'
                    ? editingCouponId
                      ? 'Updating...'
                      : 'Creating...'
                    : editingCouponId
                      ? 'Update Coupon'
                      : 'Create Coupon'}
                </button>
              </form>

              <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4 h-fit">
                {coupons.map((cp) => (
                  <div
                    key={cp.id}
                    className={`bg-white rounded-2xl border p-4 space-y-3 ${
                      cp.is_active ? 'border-stone-200' : 'border-gray-200 opacity-65'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-extrabold text-[#7A132B] text-base">{cp.code}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              cp.is_public === 0
                                ? 'bg-purple-50 text-purple-700'
                                : 'bg-blue-50 text-blue-700'
                            }`}
                          >
                            {cp.is_public === 0 ? 'Private' : 'Public'}
                          </span>
                          {Number(cp.max_uses_per_user || 0) === 1 && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800">
                              1-Time / User
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-gray-600 mt-0.5">
                          {cp.discount_type === 'percent'
                            ? `${cp.discount_value}% OFF (Max ₹${cp.max_discount || 1000})`
                            : `₹${cp.discount_value} FLAT OFF`}{' '}
                          • Min ₹{cp.min_order}
                        </p>
                        {(cp.allowed_phone || cp.expires_at || Number(cp.max_total_uses || 0) > 0) && (
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            {cp.allowed_phone ? `Only: ${cp.allowed_phone} • ` : ''}
                            {Number(cp.max_total_uses || 0) > 0
                              ? `Cap: ${cp.max_total_uses} • `
                              : ''}
                            {cp.expires_at ? `Exp: ${cp.expires_at}` : ''}
                          </p>
                        )}
                      </div>
                      <button
                        disabled={busyAction === `coupon-toggle-${cp.id}`}
                        onClick={async () => {
                          setBusyAction(`coupon-toggle-${cp.id}`);
                          try {
                            await apiFetch(`/admin/coupons/${cp.id}`, {
                              method: 'PATCH',
                              body: JSON.stringify({ is_active: !cp.is_active })
                            });
                            await loadAdminData();
                          } finally {
                            setBusyAction('');
                          }
                        }}
                        className={`text-xs font-bold px-3 py-1 rounded-full cursor-pointer ${
                          cp.is_active
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-gray-100 text-gray-500'
                        }`}
                      >
                        {busyAction === `coupon-toggle-${cp.id}`
                          ? 'Updating...'
                          : cp.is_active
                            ? 'Active'
                            : 'Disabled'}
                      </button>
                    </div>

                    {/* Usage Analytics */}
                    <div className="bg-stone-50 rounded-xl px-3 py-2 grid grid-cols-3 gap-2 text-center border border-stone-100">
                      <div>
                        <p className="text-[10px] font-semibold text-gray-400 uppercase">Used</p>
                        <p className="text-xs font-extrabold text-[#121014]">
                          {Number(cp.usage_count || 0)}x
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold text-gray-400 uppercase">
                          Discount
                        </p>
                        <p className="text-xs font-extrabold text-[#7A132B]">
                          ₹{Number(cp.total_discount_given || 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-semibold text-gray-400 uppercase">Orders</p>
                        <p className="text-xs font-extrabold text-emerald-700">
                          ₹{Number(cp.total_order_value || 0).toLocaleString('en-IN')}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 pt-1 border-t border-stone-100">
                      <button
                        onClick={() => {
                          setEditingCouponId(cp.id);
                          setCouponForm({
                            code: cp.code,
                            discount_type: cp.discount_type || 'percent',
                            discount_value: cp.discount_value,
                            min_order: cp.min_order || 0,
                            max_discount: cp.max_discount || 1000,
                            is_public: cp.is_public !== 0,
                            allowed_phone: cp.allowed_phone || '',
                            max_uses_per_user: cp.max_uses_per_user || 0,
                            max_total_uses: cp.max_total_uses || 0,
                            expires_at: cp.expires_at || '',
                            description: cp.description || ''
                          });
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-xs font-semibold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button
                        onClick={async () => {
                          setBusyAction(`coupon-usage-${cp.id}`);
                          try {
                            const res = await apiFetch(`/admin/coupons/${cp.id}/usage`);
                            setCouponUsageModal(res);
                          } catch (err) {
                            showToast(err.message, 'error');
                          } finally {
                            setBusyAction('');
                          }
                        }}
                        className="text-xs font-semibold text-[#7A132B] hover:underline cursor-pointer"
                      >
                        {busyAction === `coupon-usage-${cp.id}` ? 'Loading...' : 'Usage Log'}
                      </button>
                      <button
                        disabled={busyAction === `coupon-del-${cp.id}`}
                        onClick={async () => {
                          if (!confirm(`Delete coupon ${cp.code} permanently?`)) return;
                          setBusyAction(`coupon-del-${cp.id}`);
                          try {
                            await apiFetch(`/admin/coupons/${cp.id}`, { method: 'DELETE' });
                            showToast('Coupon deleted');
                            await loadAdminData();
                          } finally {
                            setBusyAction('');
                          }
                        }}
                        className="text-xs font-semibold text-red-600 hover:underline flex items-center gap-1 ml-auto disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                        {busyAction === `coupon-del-${cp.id}` ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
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

          {/* CAREERS & JOBS TAB */}
          {tab === 'careers' && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  setBusyAction('vacancy-save');
                  try {
                    if (editingVacancyId) {
                      await apiFetch(`/admin/careers/vacancies/${editingVacancyId}`, {
                        method: 'PUT',
                        body: JSON.stringify(vacancyForm)
                      });
                      showToast('Job vacancy updated');
                    } else {
                      await apiFetch('/admin/careers/vacancies', {
                        method: 'POST',
                        body: JSON.stringify(vacancyForm)
                      });
                      showToast('Job vacancy published');
                    }
                    setEditingVacancyId(null);
                    setVacancyForm({
                      title: '',
                      department: 'Salon & Beauty',
                      location: 'Mayur Vihar Phase 1, New Delhi',
                      job_type: 'Full-Time',
                      experience: '1-3 Years',
                      salary_range: '',
                      description: ''
                    });
                    loadAdminData();
                  } catch (err) {
                    showToast(err.message, 'error');
                  } finally {
                    setBusyAction('');
                  }
                }}
                className="bg-white rounded-3xl border border-stone-200 p-6 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-[#121014]">
                    {editingVacancyId ? 'Edit Job Vacancy' : 'Post New Job Vacancy'}
                  </h3>
                  {editingVacancyId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingVacancyId(null);
                        setVacancyForm({
                          title: '',
                          department: 'Salon & Beauty',
                          location: 'Mayur Vihar Phase 1, New Delhi',
                          job_type: 'Full-Time',
                          experience: '1-3 Years',
                          salary_range: '',
                          description: ''
                        });
                      }}
                      className="text-xs font-bold text-gray-500 hover:text-[#7A132B] cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-600">Job Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Senior Hair Stylist"
                    value={vacancyForm.title}
                    onChange={(e) => setVacancyForm({ ...vacancyForm, title: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-600">Department</label>
                  <input
                    type="text"
                    placeholder="e.g. Salon & Beauty, Academy, Makeup"
                    value={vacancyForm.department}
                    onChange={(e) => setVacancyForm({ ...vacancyForm, department: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-600">Work Location</label>
                  <input
                    type="text"
                    placeholder="e.g. Mayur Vihar Phase 1, New Delhi"
                    value={vacancyForm.location}
                    onChange={(e) => setVacancyForm({ ...vacancyForm, location: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-gray-600">Job Type</label>
                    <select
                      value={vacancyForm.job_type}
                      onChange={(e) => setVacancyForm({ ...vacancyForm, job_type: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm bg-white"
                    >
                      <option value="Full-Time">Full-Time</option>
                      <option value="Part-Time">Part-Time</option>
                      <option value="Freelance">Freelance</option>
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-gray-600">Experience</label>
                    <input
                      type="text"
                      placeholder="e.g. 1-3 Years"
                      value={vacancyForm.experience}
                      onChange={(e) =>
                        setVacancyForm({ ...vacancyForm, experience: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-xl border border-gray-200 text-sm"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-600">
                    Salary Range (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ₹20,000 - ₹35,000/mo"
                    value={vacancyForm.salary_range}
                    onChange={(e) =>
                      setVacancyForm({ ...vacancyForm, salary_range: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-gray-600">
                    Role Description &amp; Requirements
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Role responsibilities & requirements..."
                    value={vacancyForm.description}
                    onChange={(e) =>
                      setVacancyForm({ ...vacancyForm, description: e.target.value })
                    }
                    className="w-full px-3.5 py-2 rounded-xl border border-gray-200 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busyAction === 'vacancy-save'}
                  className="w-full bg-[#7A132B] hover:bg-[#121014] disabled:opacity-60 text-white font-bold py-2.5 rounded-full text-sm cursor-pointer transition flex items-center justify-center gap-2"
                >
                  {busyAction === 'vacancy-save' && <Loader2 className="w-4 h-4 animate-spin" />}
                  {busyAction === 'vacancy-save'
                    ? editingVacancyId
                      ? 'Updating...'
                      : 'Publishing...'
                    : editingVacancyId
                      ? 'Update Vacancy'
                      : 'Publish Vacancy'}
                </button>
              </form>

              <div className="lg:col-span-2 space-y-6">
                {/* Active & Closed Vacancies */}
                <div className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4">
                  <h3 className="font-bold text-[#121014]">
                    Job Vacancies ({careersData.vacancies.length})
                  </h3>
                  {careersData.vacancies.length === 0 ? (
                    <p className="text-xs text-gray-400">
                      No job vacancies posted yet. Add one using the form.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {careersData.vacancies.map((v) => (
                        <div
                          key={v.id}
                          className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${
                            v.is_active
                              ? 'border-stone-200 bg-stone-50/40'
                              : 'border-gray-200 opacity-60'
                          }`}
                        >
                          <div>
                            <h4 className="font-bold text-sm text-[#121014]">{v.title}</h4>
                            <p className="text-xs text-gray-500">
                              {v.department} • {v.location} • {v.job_type}
                              {v.salary_range ? ` • ${v.salary_range}` : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => {
                                setEditingVacancyId(v.id);
                                setVacancyForm({
                                  title: v.title || '',
                                  department: v.department || 'Salon & Beauty',
                                  location: v.location || 'Mayur Vihar Phase 1, New Delhi',
                                  job_type: v.job_type || 'Full-Time',
                                  experience: v.experience || '',
                                  salary_range: v.salary_range || '',
                                  description: v.description || ''
                                });
                                window.scrollTo({ top: 0, behavior: 'smooth' });
                              }}
                              className="text-xs font-bold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Edit3 className="w-3 h-3" /> Edit
                            </button>
                            <button
                              onClick={async () => {
                                await apiFetch(`/admin/careers/vacancies/${v.id}`, {
                                  method: 'PUT',
                                  body: JSON.stringify({ is_active: !v.is_active })
                                });
                                loadAdminData();
                              }}
                              className="text-xs font-bold px-3 py-1 rounded-full bg-stone-100 hover:bg-stone-200 text-gray-700 cursor-pointer"
                            >
                              {v.is_active ? 'Close Role' : 'Reopen'}
                            </button>
                            <button
                              onClick={async () => {
                                if (!confirm('Delete this vacancy?')) return;
                                await apiFetch(`/admin/careers/vacancies/${v.id}`, {
                                  method: 'DELETE'
                                });
                                showToast('Vacancy deleted');
                                loadAdminData();
                              }}
                              className="text-xs font-bold text-red-600 hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Job Applications */}
                <div className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4">
                  <h3 className="font-bold text-[#121014]">
                    Job Applications ({careersData.applications.length})
                  </h3>
                  {careersData.applications.length === 0 ? (
                    <p className="text-xs text-gray-400">No applications received yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {careersData.applications.map((app) => (
                        <div
                          key={app.id}
                          className="p-4 rounded-2xl border border-stone-200 bg-stone-50/40 space-y-2"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <p className="font-bold text-sm text-[#121014]">
                                {app.applicant_name}{' '}
                                <span className="text-xs font-semibold text-[#7A132B]">
                                  — {app.job_title}
                                </span>
                              </p>
                              <p className="text-xs text-gray-500">
                                {app.phone} • {app.email} • {app.city}
                                {app.experience ? ` • Exp: ${app.experience}` : ''}
                              </p>
                            </div>
                            <select
                              value={app.status}
                              onChange={async (e) => {
                                await apiFetch(`/admin/careers/applications/${app.id}`, {
                                  method: 'PATCH',
                                  body: JSON.stringify({ status: e.target.value })
                                });
                                showToast('Application status updated');
                                loadAdminData();
                              }}
                              className="border border-gray-200 rounded-lg px-2.5 py-1 bg-white text-xs font-bold"
                            >
                              {['Pending', 'Shortlisted', 'Interview', 'Hired', 'Rejected'].map(
                                (st) => (
                                  <option key={st} value={st}>
                                    {st}
                                  </option>
                                )
                              )}
                            </select>
                          </div>

                          {app.cover_note && (
                            <p className="text-xs text-gray-600">{app.cover_note}</p>
                          )}

                          {app.resume_url && (
                            <button
                              type="button"
                              disabled={busyAction === `resume-${app.id}`}
                              onClick={async () => {
                                setBusyAction(`resume-${app.id}`);
                                try {
                                  const apiBase =
                                    import.meta.env.VITE_API_URL ||
                                    'https://beautynhairacademynsalon-backend.onrender.com/api';
                                  const token = localStorage.getItem('bnh_admin_token');
                                  const resp = await fetch(
                                    `${apiBase}/admin/careers/applications/${app.id}/resume`,
                                    {
                                      headers: token ? { Authorization: `Bearer ${token}` } : {}
                                    }
                                  );
                                  if (!resp.ok) throw new Error('Unable to open resume');
                                  const blob = await resp.blob();
                                  const blobUrl = URL.createObjectURL(blob);
                                  window.open(blobUrl, '_blank', 'noopener,noreferrer');
                                } catch (err) {
                                  showToast(err.message, 'error');
                                } finally {
                                  setBusyAction('');
                                }
                              }}
                              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#7A132B] hover:underline pt-1 disabled:opacity-50 cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              {busyAction === `resume-${app.id}`
                                ? 'Opening Resume...'
                                : 'View / Download Resume'}
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ================= REVIEWS TAB ================= */}
          {tab === 'reviews' && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold text-[#121014]">Customer Reviews Management</h2>
                  <p className="text-xs text-gray-500">
                    Post new verified reviews, edit old reviews, or feature positive reviews on the Home page.
                  </p>
                </div>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={reviewSearch}
                    onChange={(e) => setReviewSearch(e.target.value)}
                    placeholder="Search reviews or service..."
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-stone-200 rounded-xl focus:outline-none focus:border-[#7A132B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Post / Edit Review Form */}
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    setBusyAction('review-save');
                    try {
                      if (editingReviewId) {
                        await apiFetch(`/admin/reviews/${editingReviewId}`, {
                          method: 'PUT',
                          body: JSON.stringify(reviewForm)
                        });
                        showToast('Review updated successfully');
                      } else {
                        await apiFetch('/admin/reviews', {
                          method: 'POST',
                          body: JSON.stringify(reviewForm)
                        });
                        showToast('Review posted successfully');
                      }
                      setEditingReviewId(null);
                      setReviewForm({
                        service_id: '',
                        author_name: '',
                        rating: 5,
                        comment: '',
                        is_featured: true
                      });
                      loadAdminData();
                    } catch (err) {
                      showToast(err.message, 'error');
                    } finally {
                      setBusyAction('');
                    }
                  }}
                  className="lg:col-span-4 bg-white rounded-3xl border border-rose-100 p-5 space-y-4 shadow-2xs"
                >
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-base text-[#121014]">
                      {editingReviewId ? 'Edit Review' : 'Post New Review'}
                    </h3>
                    {editingReviewId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingReviewId(null);
                          setReviewForm({
                            service_id: '',
                            author_name: '',
                            rating: 5,
                            comment: '',
                            is_featured: true
                          });
                        }}
                        className="text-xs font-bold text-gray-500 hover:text-rose-600 cursor-pointer"
                      >
                        Cancel
                      </button>
                    )}
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">
                      Select Service *
                    </label>
                    <select
                      required
                      value={reviewForm.service_id}
                      onChange={(e) => setReviewForm({ ...reviewForm, service_id: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-xs focus:outline-none focus:border-[#7A132B]"
                    >
                      <option value="">Choose a service...</option>
                      {services.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">
                      Customer Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={reviewForm.author_name}
                      onChange={(e) => setReviewForm({ ...reviewForm, author_name: e.target.value })}
                      placeholder="e.g. Priya Verma"
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">
                      Star Rating *
                    </label>
                    <select
                      value={reviewForm.rating}
                      onChange={(e) =>
                        setReviewForm({ ...reviewForm, rating: Number(e.target.value) })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-xs font-bold text-amber-600 focus:outline-none"
                    >
                      {[5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} ★
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="text-xs font-bold text-gray-600 block mb-1">
                      Review Comment *
                    </label>
                    <textarea
                      rows={3}
                      required
                      value={reviewForm.comment}
                      onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                      placeholder="Write the client review..."
                      className="w-full px-3 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
                    />
                  </div>

                  <label className="flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(reviewForm.is_featured)}
                      onChange={(e) =>
                        setReviewForm({ ...reviewForm, is_featured: e.target.checked })
                      }
                    />
                    Feature on Home Page (Positive Reviews)
                  </label>

                  <button
                    type="submit"
                    disabled={busyAction === 'review-save'}
                    className="w-full bg-[#7A132B] hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold py-3 rounded-xl cursor-pointer transition"
                  >
                    {busyAction === 'review-save'
                      ? 'Saving...'
                      : editingReviewId
                      ? 'Update Review'
                      : 'Post Review'}
                  </button>
                </form>

                {/* Existing Reviews List */}
                <div className="lg:col-span-8 space-y-3">
                  {reviews
                    .filter((r) => {
                      const q = reviewSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        (r.author_name || '').toLowerCase().includes(q) ||
                        (r.service_name || '').toLowerCase().includes(q) ||
                        (r.comment || '').toLowerCase().includes(q)
                      );
                    })
                    .map((rev) => (
                      <div
                        key={rev.id}
                        className="bg-white rounded-2xl border border-rose-100 p-4 shadow-2xs flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                      >
                        <div className="space-y-1.5 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-bold text-sm text-[#121014]">
                              {rev.author_name}
                            </span>
                            <span className="text-amber-500 text-xs font-bold">
                              {'★'.repeat(Math.max(1, Math.min(5, Number(rev.rating || 5))))}
                            </span>
                            {rev.service_name && (
                              <span className="text-[11px] font-semibold bg-rose-50 text-[#7A132B] px-2.5 py-0.5 rounded-full">
                                {rev.service_name}
                              </span>
                            )}
                            {Boolean(rev.is_featured) && (
                              <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">
                                Featured on Home
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-600 leading-relaxed">{rev.comment}</p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingReviewId(rev.id);
                              setReviewForm({
                                service_id: String(rev.service_id || ''),
                                author_name: rev.author_name || '',
                                rating: Number(rev.rating || 5),
                                comment: rev.comment || '',
                                is_featured: Boolean(rev.is_featured)
                              });
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                            className="inline-flex items-center gap-1 text-xs font-bold text-[#7A132B] bg-rose-50 hover:bg-rose-100 px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            disabled={busyAction === `rev-del-${rev.id}`}
                            onClick={async () => {
                              setBusyAction(`rev-del-${rev.id}`);
                              try {
                                await apiFetch(`/admin/reviews/${rev.id}`, { method: 'DELETE' });
                                showToast('Review deleted');
                                loadAdminData();
                              } catch (err) {
                                showToast(err.message, 'error');
                              } finally {
                                setBusyAction('');
                              }
                            }}
                            className="inline-flex items-center gap-1 text-xs font-bold text-red-600 bg-red-50 hover:bg-red-100 px-3 py-1.5 rounded-lg cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  {reviews.length === 0 && (
                    <div className="bg-white rounded-2xl border border-rose-100 p-8 text-center text-xs text-gray-400">
                      No reviews posted yet. Use the form to post the first verified review!
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'users' && <UsersManager usersData={usersData} onToast={showToast} />}
        </main>
      </div>

      {/* COUPON USAGE MODAL */}
      {couponUsageModal && (
        <div
          onClick={() => setCouponUsageModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-4 max-h-[85vh] overflow-y-auto shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#7A132B]">
                  Coupon Usage History
                </p>
                <h3 className="text-lg font-bold text-[#121014]">
                  {couponUsageModal.coupon?.code} ({couponUsageModal.bookings?.length || 0} Uses)
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setCouponUsageModal(null)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-gray-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {!couponUsageModal.bookings?.length ? (
              <p className="text-xs text-gray-500 py-8 text-center">
                No customer has used this coupon yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-stone-200 text-gray-500">
                      <th className="pb-2.5 font-semibold">Booking</th>
                      <th className="pb-2.5 font-semibold">Customer</th>
                      <th className="pb-2.5 font-semibold">Discount</th>
                      <th className="pb-2.5 font-semibold">Order Total</th>
                      <th className="pb-2.5 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {couponUsageModal.bookings.map((b) => (
                      <tr key={b.id}>
                        <td className="py-2.5 font-bold text-[#7A132B]">
                          {b.booking_code}
                          <span className="block text-[10px] font-normal text-gray-400">
                            {b.booking_date}
                          </span>
                        </td>
                        <td className="py-2.5">
                          <p className="font-semibold text-[#121014]">{b.customer_name}</p>
                          <p className="text-gray-500">{b.customer_phone}</p>
                        </td>
                        <td className="py-2.5 font-bold text-emerald-700">-₹{b.discount}</td>
                        <td className="py-2.5 font-bold">₹{b.total}</td>
                        <td className="py-2.5">
                          <span className="px-2 py-0.5 rounded-full bg-stone-100 font-semibold">
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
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
