import { useMemo, useState } from 'react';
import {
  Briefcase,
  Check,
  Edit3,
  Home,
  Loader2,
  Mail,
  MapPin,
  Phone,
  Search,
  ShieldCheck,
  Star,
  Store,
  Trash2,
  Upload,
  User
} from 'lucide-react';
import { apiFetch, uploadMedia } from '../api/client';

const EMPTY_FORM = {
  name: '',
  phone: '',
  email: '',
  specialty: '',
  city: 'Mayur Vihar Phase 1, Delhi',
  experience: '1-3 Years',
  service_mode: 'both',
  categories: [],
  address: '',
  id_proof: '',
  photo: '',
  notes: '',
  rating: 4.9,
  is_available: true
};

const SERVICE_MODE_LABELS = {
  both: 'Home & Studio',
  home: 'At Home Only',
  salon: 'Studio Only'
};

export default function BeauticiansManager({ beauticians, categories, showToast, onRefresh }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [busyKey, setBusyKey] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const availableCount = beauticians.filter((b) => Number(b.is_available) === 1).length;
  const busyCount = beauticians.length - availableCount;

  const filteredBeauticians = useMemo(() => {
    const q = search.trim().toLowerCase();
    return beauticians.filter((bt) => {
      if (catFilter !== 'All') {
        const cats = Array.isArray(bt.categories) ? bt.categories : [];
        const hay = `${cats.join(' ')} ${bt.specialty || ''}`.toLowerCase();
        if (!hay.includes(catFilter.toLowerCase())) return false;
      }
      if (q) {
        const hay = `${bt.name || ''} ${bt.phone || ''} ${bt.specialty || ''} ${bt.city || ''} ${(bt.categories || []).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [beauticians, search, catFilter]);

  function toggleCategory(catName) {
    setForm((prev) => {
      const exists = prev.categories.includes(catName);
      const next = exists
        ? prev.categories.filter((c) => c !== catName)
        : [...prev.categories, catName];
      return { ...prev, categories: next };
    });
  }

  function startEdit(bt) {
    setEditingId(bt.id);
    setForm({
      name: bt.name || '',
      phone: bt.phone || '',
      email: bt.email || '',
      specialty: bt.specialty || '',
      city: bt.city || 'Mayur Vihar Phase 1, Delhi',
      experience: bt.experience || '1-3 Years',
      service_mode: bt.service_mode || 'both',
      categories: Array.isArray(bt.categories) ? bt.categories : [],
      address: bt.address || '',
      id_proof: bt.id_proof || '',
      photo: bt.photo || '',
      notes: bt.notes || '',
      rating: Number(bt.rating || 4.9),
      is_available: Number(bt.is_available ?? 1) === 1
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function cancelEdit() {
    setEditingId(null);
    setForm(EMPTY_FORM);
  }

  async function handlePhotoUpload(file) {
    if (!file) return;
    setUploadingPhoto(true);
    try {
      const uploaded = await uploadMedia(file);
      setForm((prev) => ({ ...prev, photo: uploaded.url }));
      showToast('Profile photo uploaded');
    } catch (err) {
      showToast(err.message || 'Upload failed', 'error');
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      showToast('Full name and phone number are required', 'error');
      return;
    }
    setBusyKey('save');
    try {
      if (editingId) {
        await apiFetch(`/admin/beauticians/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form)
        });
        showToast('Beautician profile updated');
      } else {
        await apiFetch('/admin/beauticians', {
          method: 'POST',
          body: JSON.stringify(form)
        });
        showToast('Beautician added successfully');
      }
      cancelEdit();
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyKey('');
    }
  }

  async function handleToggleAvailable(bt) {
    const nextAvail = Number(bt.is_available) === 1 ? 0 : 1;
    setBusyKey(`toggle-${bt.id}`);
    try {
      await apiFetch(`/admin/beauticians/${bt.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_available: nextAvail })
      });
      showToast(nextAvail ? `${bt.name} marked Available` : `${bt.name} marked Busy / Off`);
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyKey('');
    }
  }

  async function handleDelete(bt) {
    if (!window.confirm(`Delete beautician "${bt.name}"? Assigned past bookings will remain safe.`)) {
      return;
    }
    setBusyKey(`del-${bt.id}`);
    try {
      await apiFetch(`/admin/beauticians/${bt.id}`, { method: 'DELETE' });
      if (editingId === bt.id) cancelEdit();
      showToast('Beautician removed');
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyKey('');
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Stats + Search & Category Filter */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center">
        <div className="md:col-span-5 grid grid-cols-3 gap-2.5">
          <div className="bg-white rounded-2xl border border-stone-200 p-3.5">
            <p className="text-[10px] font-bold uppercase text-gray-400">Total Staff</p>
            <p className="text-xl font-extrabold text-[#121014] mt-0.5">{beauticians.length}</p>
          </div>
          <div className="bg-white rounded-2xl border border-emerald-200 p-3.5">
            <p className="text-[10px] font-bold uppercase text-emerald-600">Available</p>
            <p className="text-xl font-extrabold text-emerald-700 mt-0.5">{availableCount}</p>
          </div>
          <div className="bg-white rounded-2xl border border-amber-200 p-3.5">
            <p className="text-[10px] font-bold uppercase text-amber-600">Busy / Off</p>
            <p className="text-xl font-extrabold text-amber-700 mt-0.5">{busyCount}</p>
          </div>
        </div>

        <div className="md:col-span-7 flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search beautician by name, phone, city, skill..."
              className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white border border-stone-200 text-xs focus:outline-none focus:border-[#7A132B]"
            />
          </div>
          <select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-white border border-stone-200 text-xs font-bold text-gray-700 focus:outline-none focus:border-[#7A132B]"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main 2-Column Layout: Form + Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add / Edit Beautician Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 space-y-3.5 shadow-2xs"
        >
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#7A132B]">
                {editingId ? 'Update Expert Profile' : 'Onboard Beautician'}
              </p>
              <h3 className="text-base font-extrabold text-[#121014]">
                {editingId ? 'Edit Beautician Details' : 'Add New Beautician'}
              </h3>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={cancelEdit}
                className="text-xs font-bold text-gray-500 hover:text-rose-600 cursor-pointer"
              >
                Cancel Edit
              </button>
            )}
          </div>

          {/* Photo URL + Upload */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-gray-600 block">
              Profile Photo (Link or Upload)
            </label>
            <div className="flex items-center gap-2.5">
              {form.photo ? (
                <img
                  src={form.photo}
                  alt="Preview"
                  className="w-11 h-11 rounded-full object-cover border border-rose-200 shrink-0"
                />
              ) : (
                <div className="w-11 h-11 rounded-full bg-rose-50 text-[#7A132B] flex items-center justify-center shrink-0">
                  <User className="w-5 h-5" />
                </div>
              )}
              <input
                type="url"
                value={form.photo}
                onChange={(e) => setForm({ ...form, photo: e.target.value })}
                placeholder="Paste photo URL..."
                className="flex-1 min-w-0 px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
              />
              <label className="inline-flex items-center gap-1 bg-rose-50 hover:bg-rose-100 text-[#7A132B] text-xs font-bold px-3 py-2 rounded-xl cursor-pointer shrink-0">
                {uploadingPhoto ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                Upload
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                />
              </label>
            </div>
          </div>

          {/* Name & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-600">Full Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Priya Sharma"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-600">Phone Number *</label>
              <input
                type="tel"
                required
                placeholder="10-digit mobile number"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
              />
            </div>
          </div>

          {/* Email & Experience */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-600">Email (Optional)</label>
              <input
                type="email"
                placeholder="priya@example.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-600">Experience *</label>
              <select
                value={form.experience}
                onChange={(e) => setForm({ ...form, experience: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs focus:outline-none focus:border-[#7A132B]"
              >
                <option value="Under 1 Year">Under 1 Year</option>
                <option value="1-3 Years">1-3 Years</option>
                <option value="3-5 Years">3-5 Years</option>
                <option value="5+ Years">5+ Years (Senior Expert)</option>
              </select>
            </div>
          </div>

          {/* Categories Multi-Select */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-bold text-gray-600 block">
              Categories She Can Perform (Select Multiple) *
            </label>
            <div className="flex flex-wrap gap-1.5">
              {categories.map((cat) => {
                const selected = form.categories.includes(cat.name);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCategory(cat.name)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition cursor-pointer ${
                      selected
                        ? 'bg-[#7A132B] text-white border-[#7A132B] shadow-2xs'
                        : 'bg-stone-50 text-gray-700 border-stone-200 hover:border-rose-300'
                    }`}
                  >
                    {selected && <Check className="w-3 h-3" />}
                    {cat.name}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Specialty & Service Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-600">
                Key Specialty / Skills *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Bridal Makeup, HydraFacial, Rica Wax"
                value={form.specialty}
                onChange={(e) => setForm({ ...form, specialty: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-600">Service Mode *</label>
              <select
                value={form.service_mode}
                onChange={(e) => setForm({ ...form, service_mode: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 bg-white text-xs focus:outline-none focus:border-[#7A132B]"
              >
                <option value="both">Home &amp; Studio (Both)</option>
                <option value="home">Salon at Home Only</option>
                <option value="salon">Studio Only</option>
              </select>
            </div>
          </div>

          {/* City & Rating */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
              <label className="text-[11px] font-bold text-gray-600">City / Service Zone *</label>
              <input
                type="text"
                required
                placeholder="e.g. Mayur Vihar Phase 1, Noida"
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-600">Rating</label>
              <input
                type="number"
                step="0.1"
                min="1"
                max="5"
                value={form.rating}
                onChange={(e) => setForm({ ...form, rating: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs"
              />
            </div>
          </div>

          {/* Address & ID Verification */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-600">Residential Address</label>
              <input
                type="text"
                placeholder="Area / Flat / Landmark"
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-bold text-gray-600">
                ID Proof / Verification Ref
              </label>
              <input
                type="text"
                placeholder="e.g. Aadhaar Verified • XXXX-4321"
                value={form.id_proof}
                onChange={(e) => setForm({ ...form, id_proof: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
              />
            </div>
          </div>

          {/* Notes */}
          <div className="space-y-1">
            <label className="text-[11px] font-bold text-gray-600">
              Shift Timing / Admin Notes
            </label>
            <textarea
              rows={2}
              placeholder="e.g. 9 AM - 7 PM, Certified in O3+ & Airbrush, Kit Issued"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-bold text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.is_available)}
              onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
            />
            Currently Available for Bookings
          </label>

          <button
            type="submit"
            disabled={busyKey === 'save' || uploadingPhoto}
            className="w-full bg-[#7A132B] hover:bg-[#121014] disabled:opacity-60 text-white font-bold py-3 rounded-xl text-xs shadow-sm transition cursor-pointer"
          >
            {busyKey === 'save'
              ? 'Saving...'
              : editingId
              ? 'Update Beautician Profile'
              : 'Add Beautician'}
          </button>
        </form>

        {/* Beauticians Cards Grid */}
        <div className="lg:col-span-7 space-y-3.5">
          {filteredBeauticians.length === 0 ? (
            <div className="bg-white rounded-3xl border border-stone-200 p-10 text-center text-xs text-gray-400">
              No matching beauticians found.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredBeauticians.map((bt) => {
                const isAvail = Number(bt.is_available) === 1;
                const btCats = Array.isArray(bt.categories) ? bt.categories : [];
                const isEditing = editingId === bt.id;

                return (
                  <div
                    key={bt.id}
                    className={`bg-white rounded-3xl border p-4 shadow-2xs space-y-3 transition ${
                      isEditing
                        ? 'border-[#7A132B] ring-1 ring-rose-200'
                        : isAvail
                        ? 'border-stone-200'
                        : 'border-amber-200 bg-amber-50/20'
                    }`}
                  >
                    {/* Header */}
                    <div className="flex items-start gap-3">
                      {bt.photo ? (
                        <img
                          src={bt.photo}
                          alt={bt.name}
                          className="w-12 h-12 rounded-2xl object-cover border border-rose-100 shrink-0"
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-[#7A132B] font-extrabold text-sm flex items-center justify-center shrink-0">
                          {(bt.name || 'BH')
                            .split(' ')
                            .filter(Boolean)
                            .slice(0, 2)
                            .map((w) => w[0]?.toUpperCase())
                            .join('')}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="font-extrabold text-sm text-[#121014] truncate">
                            {bt.name}
                          </h4>
                          <span className="inline-flex items-center gap-0.5 text-[11px] font-bold text-amber-600 shrink-0">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {bt.rating || 4.9}
                          </span>
                        </div>
                        <p className="text-xs font-semibold text-[#7A132B] line-clamp-1">
                          {bt.specialty}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              isAvail
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-100 text-amber-800 border border-amber-200'
                            }`}
                          >
                            {isAvail ? 'Available' : 'Busy / Off'}
                          </span>
                          <span className="text-[10px] font-semibold bg-stone-100 text-gray-700 px-2 py-0.5 rounded-full inline-flex items-center gap-0.5">
                            {bt.service_mode === 'salon' ? (
                              <Store className="w-2.5 h-2.5" />
                            ) : (
                              <Home className="w-2.5 h-2.5" />
                            )}
                            {SERVICE_MODE_LABELS[bt.service_mode] || 'Home & Studio'}
                          </span>
                          {Number(bt.bookings_count || 0) > 0 && (
                            <span className="text-[10px] font-bold bg-rose-50 text-[#7A132B] px-2 py-0.5 rounded-full">
                              {bt.bookings_count} Booking{bt.bookings_count > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Category Skill Tags */}
                    {btCats.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {btCats.map((catName) => (
                          <span
                            key={catName}
                            className="text-[10px] font-bold bg-rose-50/80 text-[#7A132B] border border-rose-100 px-2 py-0.5 rounded-lg"
                          >
                            {catName}
                          </span>
                        ))}
                      </div>
                    )}

                    {/* Contact & Info */}
                    <div className="space-y-1 text-[11px] text-gray-600 pt-1 border-t border-stone-100">
                      <p className="flex items-center gap-1.5">
                        <Phone className="w-3 h-3 text-[#7A132B] shrink-0" />
                        <span className="font-semibold text-[#121014]">{bt.phone}</span>
                        {bt.experience && (
                          <span className="text-gray-400">• {bt.experience}</span>
                        )}
                      </p>
                      {bt.email && (
                        <p className="flex items-center gap-1.5 truncate">
                          <Mail className="w-3 h-3 text-gray-400 shrink-0" />
                          <span className="truncate">{bt.email}</span>
                        </p>
                      )}
                      <p className="flex items-center gap-1.5">
                        <MapPin className="w-3 h-3 text-gray-400 shrink-0" />
                        <span className="truncate">
                          {bt.address ? `${bt.address}, ${bt.city}` : bt.city}
                        </span>
                      </p>
                      {bt.id_proof && (
                        <p className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                          <ShieldCheck className="w-3 h-3 shrink-0" />
                          <span className="truncate">{bt.id_proof}</span>
                        </p>
                      )}
                      {bt.notes && (
                        <p className="flex items-start gap-1.5 text-gray-500">
                          <Briefcase className="w-3 h-3 shrink-0 mt-0.5" />
                          <span className="line-clamp-2">{bt.notes}</span>
                        </p>
                      )}
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-2 pt-2 border-t border-stone-100">
                      <button
                        type="button"
                        disabled={busyKey === `toggle-${bt.id}`}
                        onClick={() => handleToggleAvailable(bt)}
                        className={`flex-1 text-[11px] font-bold py-1.5 rounded-xl transition cursor-pointer ${
                          isAvail
                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-800'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        {isAvail ? 'Mark Busy' : 'Mark Available'}
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(bt)}
                        className="inline-flex items-center gap-1 text-[11px] font-bold px-3 py-1.5 rounded-xl bg-stone-100 hover:bg-stone-200 text-[#121014] cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" /> Edit
                      </button>
                      <button
                        type="button"
                        disabled={busyKey === `del-${bt.id}`}
                        onClick={() => handleDelete(bt)}
                        aria-label="Delete beautician"
                        className="p-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
