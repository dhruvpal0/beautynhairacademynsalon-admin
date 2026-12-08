import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Image as ImageIcon,
  Loader2,
  Package,
  Save,
  Search,
  Sparkles,
  Upload,
  Video
} from 'lucide-react';

export default function PackageEditorPage({
  mode,
  pkgForm,
  setPkgForm,
  categories,
  allServices,
  uploadingField,
  saving,
  onFileUpload,
  onSubmit,
  onCancel
}) {
  const [svcSearch, setSvcSearch] = useState('');
  const [svcCatFilter, setSvcCatFilter] = useState('All');
  const [selectedIds, setSelectedIds] = useState(() => {
    if (mode === 'edit' && pkgForm.inclusions) {
      const incList = pkgForm.inclusions
        .split('|')
        .map((s) => s.trim().toLowerCase())
        .filter(Boolean);
      return allServices
        .filter((s) => !s.is_package && incList.includes(s.name.toLowerCase()))
        .map((s) => s.id);
    }
    return [];
  });

  const singleServices = useMemo(
    () => allServices.filter((s) => !s.is_package),
    [allServices]
  );

  const selectedServices = useMemo(
    () => singleServices.filter((s) => selectedIds.includes(s.id)),
    [singleServices, selectedIds]
  );

  const combinedPrice = selectedServices.reduce((sum, s) => sum + Number(s.price || 0), 0);
  const combinedDuration = selectedServices.reduce(
    (sum, s) => sum + Number(s.duration_mins || 0),
    0
  );

  const filteredSingleServices = useMemo(() => {
    const q = svcSearch.trim().toLowerCase();
    return singleServices.filter((s) => {
      if (svcCatFilter !== 'All' && s.category_slug !== svcCatFilter) return false;
      if (q && !s.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [singleServices, svcCatFilter, svcSearch]);

  function toggleService(svc) {
    const exists = selectedIds.includes(svc.id);
    const nextIds = exists
      ? selectedIds.filter((id) => id !== svc.id)
      : [...selectedIds, svc.id];
    setSelectedIds(nextIds);

    const nextServices = singleServices.filter((s) => nextIds.includes(s.id));
    const nextCombined = nextServices.reduce((sum, s) => sum + Number(s.price || 0), 0);
    const nextDuration = nextServices.reduce(
      (sum, s) => sum + Number(s.duration_mins || 0),
      0
    );
    const nextInclusions = nextServices.map((s) => s.name).join('|');

    setPkgForm((prev) => ({
      ...prev,
      original_price: nextCombined > 0 ? String(nextCombined) : prev.original_price,
      duration_mins: nextDuration > 0 ? nextDuration : prev.duration_mins,
      inclusions: nextInclusions || prev.inclusions,
      image: prev.image || nextServices[0]?.image || ''
    }));
  }

  const selectedCat = categories.find((c) => String(c.id) === String(pkgForm.category_id));
  const subcategories = selectedCat?.subcategories || [];

  const orig = Number(pkgForm.original_price) || 0;
  const offer = Number(pkgForm.price) || 0;
  const savings = orig > offer ? orig - offer : 0;
  const discountPct = orig > offer && orig > 0 ? Math.round((savings / orig) * 100) : 0;
  const inclusionSteps = (pkgForm.inclusions || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-white rounded-3xl border border-stone-200 p-5 flex flex-wrap items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-stone-100 hover:bg-stone-200 text-[#121014] text-xs font-bold transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Packages
          </button>
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-[#7A132B]">
              {mode === 'new' ? 'Create Value Combo' : 'Update Value Combo'}
            </p>
            <h2 className="text-xl font-bold text-[#121014]">
              {mode === 'new' ? 'Create New Package' : `Edit: ${pkgForm.name || 'Package'}`}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-5 py-2.5 rounded-full border border-stone-200 text-xs font-bold text-gray-600 hover:bg-stone-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={Boolean(uploadingField) || saving}
            className="inline-flex items-center gap-2 bg-[#7A132B] hover:bg-[#121014] disabled:opacity-60 text-white text-xs font-bold px-6 py-2.5 rounded-full shadow-sm transition cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            {saving
              ? 'Saving...'
              : mode === 'new'
                ? 'Publish Package'
                : 'Save Package'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          {/* Step 1: Multi-Service Selector */}
          <section className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-[#121014] flex items-center gap-2">
                  <Package className="w-4 h-4 text-[#7A132B]" />
                  1. Select Services to Include in Package
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Pick 2 or more services. Combined price &amp; duration auto-calculate below.
                </p>
              </div>
              {selectedServices.length > 0 && (
                <span className="bg-rose-50 text-[#7A132B] text-xs font-bold px-3 py-1.5 rounded-full border border-rose-200">
                  {selectedServices.length} selected • Combined ₹{combinedPrice.toLocaleString('en-IN')} • {combinedDuration}m
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-3.5 h-3.5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={svcSearch}
                  onChange={(e) => setSvcSearch(e.target.value)}
                  placeholder="Search services to bundle..."
                  className="w-full pl-9 pr-3 py-2 rounded-full border border-stone-200 text-xs focus:outline-none focus:border-[#7A132B]"
                />
              </div>
              <select
                value={svcCatFilter}
                onChange={(e) => setSvcCatFilter(e.target.value)}
                className="px-3.5 py-2 rounded-full border border-stone-200 text-xs font-semibold bg-white focus:outline-none"
              >
                <option value="All">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="max-h-72 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1">
              {filteredSingleServices.map((svc) => {
                const isSelected = selectedIds.includes(svc.id);
                return (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => toggleService(svc)}
                    className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition cursor-pointer ${
                      isSelected
                        ? 'bg-rose-50/80 border-[#7A132B] shadow-2xs'
                        : 'bg-stone-50/50 border-stone-200 hover:border-rose-300'
                    }`}
                  >
                    <img
                      src={svc.image}
                      alt={svc.name}
                      className="w-11 h-11 rounded-xl object-cover shrink-0"
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-bold text-[#121014] truncate">{svc.name}</p>
                      <p className="text-[11px] text-gray-500">
                        ₹{svc.price} • {svc.duration_mins}m • {svc.category_name}
                      </p>
                    </div>
                    <span
                      className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 border ${
                        isSelected
                          ? 'bg-[#7A132B] border-[#7A132B] text-white'
                          : 'bg-white border-stone-300'
                      }`}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Package Details & Discounted Price */}
          <section className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3">
              <h3 className="text-base font-bold text-[#121014]">
                2. Package Title &amp; Combo Pricing
              </h3>
              {savings > 0 && (
                <span className="bg-emerald-50 text-emerald-700 text-xs font-bold px-3 py-1 rounded-full">
                  Saves ₹{savings.toLocaleString('en-IN')} ({discountPct}% OFF)
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Main Category *</label>
                <select
                  required
                  value={pkgForm.category_id}
                  onChange={(e) => {
                    const nextCatId = e.target.value;
                    const nextCat = categories.find((c) => String(c.id) === String(nextCatId));
                    setPkgForm({
                      ...pkgForm,
                      category_id: nextCatId,
                      subcategory_id: nextCat?.subcategories?.[0]?.id || ''
                    });
                  }}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm bg-white"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Subcategory</label>
                <select
                  value={pkgForm.subcategory_id || ''}
                  onChange={(e) => setPkgForm({ ...pkgForm, subcategory_id: e.target.value })}
                  disabled={subcategories.length === 0}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm bg-white disabled:bg-stone-50"
                >
                  <option value="">-- Optional Subcategory --</option>
                  {subcategories.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Package Name *</label>
              <input
                type="text"
                required
                placeholder="e.g. Pre-Bridal Complete Glow Combo (Waxing + Facial + Mani-Pedi)"
                value={pkgForm.name}
                onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#7A132B]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">
                  Combined Original Price (₹) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="e.g. 3499"
                  value={pkgForm.original_price}
                  onChange={(e) => setPkgForm({ ...pkgForm, original_price: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">
                  Package Offer Price (₹) *
                </label>
                <input
                  type="number"
                  required
                  min="1"
                  placeholder="Lower than combined price"
                  value={pkgForm.price}
                  onChange={(e) => setPkgForm({ ...pkgForm, price: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm focus:outline-none focus:border-[#7A132B]"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Total Duration (Mins) *</label>
                <input
                  type="number"
                  required
                  min="10"
                  value={pkgForm.duration_mins}
                  onChange={(e) => setPkgForm({ ...pkgForm, duration_mins: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm"
                />
              </div>
            </div>

            {orig > 0 && offer >= orig && (
              <p className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-3.5 py-2 rounded-xl">
                Tip: Set Package Offer Price lower than Combined Price (₹{orig}) so customers get combo savings.
              </p>
            )}

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">Package Description</label>
              <textarea
                rows={3}
                placeholder="Explain why this combo is great value..."
                value={pkgForm.description}
                onChange={(e) => setPkgForm({ ...pkgForm, description: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold text-gray-700">
                Included Services (`|` separated)
              </label>
              <input
                type="text"
                placeholder="Full Arms Rica Wax|O3+ Facial|Korean Mani-Pedi"
                value={pkgForm.inclusions}
                onChange={(e) => setPkgForm({ ...pkgForm, inclusions: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-xs bg-stone-50"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Service Mode</label>
                <select
                  value={pkgForm.service_mode}
                  onChange={(e) => setPkgForm({ ...pkgForm, service_mode: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm bg-white"
                >
                  <option value="both">At Home &amp; Salon Studio</option>
                  <option value="home">At Home Only</option>
                  <option value="salon">Salon Studio Only</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-700">Package Badge</label>
                <input
                  type="text"
                  placeholder="e.g. Value Combo, Bridal Deal"
                  value={pkgForm.badge}
                  onChange={(e) => setPkgForm({ ...pkgForm, badge: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-stone-200 text-sm"
                />
              </div>
            </div>
          </section>

          {/* Step 3: Media */}
          <section className="bg-white rounded-3xl border border-stone-200 p-6 space-y-4 shadow-2xs">
            <h3 className="text-base font-bold text-[#121014] border-b border-stone-100 pb-3">
              3. Package Cover Image &amp; Video (Cloudinary)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2 bg-stone-50 p-4 rounded-2xl border border-stone-200/80">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#121014] flex items-center gap-1.5">
                    <ImageIcon className="w-4 h-4 text-[#7A132B]" /> Cover Image
                  </span>
                  <label className="inline-flex items-center gap-1.5 bg-[#121014] hover:bg-[#7A132B] text-white text-[11px] font-bold px-3 py-1.5 rounded-full cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingField === 'image' ? 'Uploading...' : 'Upload'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={Boolean(uploadingField)}
                      onChange={(e) => onFileUpload(e, 'image')}
                    />
                  </label>
                </div>
                <input
                  type="url"
                  placeholder="Or paste Image URL"
                  value={pkgForm.image}
                  onChange={(e) => setPkgForm({ ...pkgForm, image: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs"
                />
                {pkgForm.image && (
                  <img
                    src={pkgForm.image}
                    alt="Preview"
                    className="h-36 w-full object-cover rounded-xl border border-stone-200"
                  />
                )}
              </div>

              <div className="space-y-2 bg-stone-50 p-4 rounded-2xl border border-stone-200/80">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#121014] flex items-center gap-1.5">
                    <Video className="w-4 h-4 text-[#7A132B]" /> Video (Optional)
                  </span>
                  <label className="inline-flex items-center gap-1.5 bg-[#7A132B] hover:bg-[#121014] text-white text-[11px] font-bold px-3 py-1.5 rounded-full cursor-pointer">
                    <Video className="w-3.5 h-3.5" />
                    {uploadingField === 'video_url' ? 'Uploading...' : 'Upload'}
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      disabled={Boolean(uploadingField)}
                      onChange={(e) => onFileUpload(e, 'video_url')}
                    />
                  </label>
                </div>
                <input
                  type="url"
                  placeholder="Or paste Video URL"
                  value={pkgForm.video_url}
                  onChange={(e) => setPkgForm({ ...pkgForm, video_url: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-stone-200 bg-white text-xs"
                />
                {pkgForm.video_url && (
                  <video
                    src={pkgForm.video_url}
                    controls
                    className="h-36 w-full rounded-xl bg-black object-cover"
                  />
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Live Customer Package Preview */}
        <div className="lg:sticky lg:top-6 bg-white rounded-3xl border border-stone-200 p-5 space-y-4 shadow-2xs">
          <span className="text-xs font-bold uppercase tracking-wider text-[#7A132B] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Package Card Preview
          </span>

          <div className="rounded-2xl border border-rose-100 overflow-hidden bg-[#FBF9F5]">
            <div className="relative h-44 bg-rose-50">
              {pkgForm.image ? (
                <img
                  src={pkgForm.image}
                  alt={pkgForm.name || 'Package'}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                  Package Image
                </div>
              )}
              {discountPct > 0 && (
                <span className="absolute top-3 right-3 bg-rose-600 text-white text-[11px] font-bold px-2.5 py-1 rounded-full">
                  {discountPct}% OFF
                </span>
              )}
            </div>
            <div className="p-4 space-y-2">
              <p className="text-[10px] font-bold uppercase text-[#7A132B]">
                {selectedCat?.name || 'Package'}
              </p>
              <h4 className="font-bold text-sm text-[#121014]">
                {pkgForm.name || 'Your Combo Package Name'}
              </h4>
              <p className="text-xs text-gray-500 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#7A132B]" />
                {pkgForm.duration_mins || 60} mins
              </p>
              <div className="flex items-baseline gap-2">
                <span className="text-lg font-extrabold text-[#121014]">
                  ₹{pkgForm.price || 0}
                </span>
                {orig > offer && (
                  <span className="text-xs line-through text-gray-400">₹{orig}</span>
                )}
              </div>
              {inclusionSteps.length > 0 && (
                <div className="pt-2 border-t border-rose-100 space-y-1">
                  {inclusionSteps.map((step, i) => (
                    <p key={i} className="text-[11px] text-gray-600 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                      <span className="truncate">{step}</span>
                    </p>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </form>
  );
}
