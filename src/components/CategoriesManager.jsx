import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Edit3,
  FolderPlus,
  Image as ImageIcon,
  Layers,
  Loader2,
  PauseCircle,
  PlayCircle,
  Plus,
  Scissors,
  Trash2,
  Upload,
  X
} from 'lucide-react';
import { apiFetch, uploadMedia } from '../api/client';

export default function CategoriesManager({
  categories,
  services,
  showToast,
  onRefresh,
  onCreateServiceIn,
  onEditService,
  onDeleteService,
  onToggleServiceActive
}) {
  const [expandedCatId, setExpandedCatId] = useState(null);
  const [selectedSubFilterByCat, setSelectedSubFilterByCat] = useState({});
  const [busyKey, setBusyKey] = useState('');
  const [uploading, setUploading] = useState(false);

  // Category modal state
  const [catModal, setCatModal] = useState(null); // null | { mode: 'new' | 'edit', id?: number }
  const [catForm, setCatForm] = useState({
    name: '',
    image: '',
    description: '',
    sort_order: 0,
    is_active: true
  });

  // Subcategory modal state
  const [subModal, setSubModal] = useState(null); // null | { mode: 'new' | 'edit', id?: number }
  const [subForm, setSubForm] = useState({
    category_id: '',
    name: '',
    image: '',
    description: '',
    sort_order: 0,
    is_active: true
  });

  const activeCatsCount = categories.filter((c) => Number(c.is_active ?? 1) === 1).length;
  const pausedCatsCount = categories.length - activeCatsCount;
  const totalSubsCount = categories.reduce((sum, c) => sum + (c.subcategories?.length || 0), 0);

  function openNewCategory() {
    setCatForm({
      name: '',
      image: '',
      description: '',
      sort_order: categories.length + 1,
      is_active: true
    });
    setCatModal({ mode: 'new' });
  }

  function openEditCategory(cat) {
    setCatForm({
      name: cat.name || '',
      image: cat.image || '',
      description: cat.description || '',
      sort_order: Number(cat.sort_order || 0),
      is_active: Number(cat.is_active ?? 1) === 1
    });
    setCatModal({ mode: 'edit', id: cat.id });
  }

  function openNewSubcategory(defaultCatId = '') {
    const firstCat = defaultCatId || String(categories[0]?.id || '');
    const parentCat = categories.find((c) => String(c.id) === String(firstCat));
    setSubForm({
      category_id: String(firstCat),
      name: '',
      image: '',
      description: '',
      sort_order: (parentCat?.subcategories?.length || 0) + 1,
      is_active: true
    });
    setSubModal({ mode: 'new' });
  }

  function openEditSubcategory(sub) {
    setSubForm({
      category_id: String(sub.category_id || ''),
      name: sub.name || '',
      image: sub.image || '',
      description: sub.description || '',
      sort_order: Number(sub.sort_order || 0),
      is_active: Number(sub.is_active ?? 1) === 1
    });
    setSubModal({ mode: 'edit', id: sub.id });
  }

  async function handleImageUpload(file, setter) {
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadMedia(file);
      setter((prev) => ({ ...prev, image: uploaded.url }));
      showToast('Image uploaded to Cloudinary');
    } catch (err) {
      showToast(err.message || 'Image upload failed', 'error');
    } finally {
      setUploading(false);
    }
  }

  async function handleSaveCategory(e) {
    e.preventDefault();
    setBusyKey('save-cat');
    try {
      if (catModal.mode === 'edit') {
        await apiFetch(`/admin/categories/${catModal.id}`, {
          method: 'PUT',
          body: JSON.stringify(catForm)
        });
        showToast('Category updated');
      } else {
        await apiFetch('/admin/categories', {
          method: 'POST',
          body: JSON.stringify(catForm)
        });
        showToast('Category created');
      }
      setCatModal(null);
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyKey('');
    }
  }

  async function handleToggleCategory(cat) {
    const nextActive = Number(cat.is_active ?? 1) === 1 ? 0 : 1;
    setBusyKey(`cat-toggle-${cat.id}`);
    try {
      await apiFetch(`/admin/categories/${cat.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: nextActive })
      });
      showToast(
        nextActive === 0
          ? `${cat.name} paused — hidden from website`
          : `${cat.name} resumed — now live on website`
      );
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyKey('');
    }
  }

  async function handleDeleteCategory(cat) {
    const msg =
      cat.services_count > 0
        ? `Delete "${cat.name}"? This will also delete its ${cat.services_count} service(s) and subcategories. Tip: Use PAUSE instead if you only want to hide it temporarily.`
        : `Delete category "${cat.name}"?`;
    if (!window.confirm(msg)) return;
    setBusyKey(`cat-del-${cat.id}`);
    try {
      await apiFetch(`/admin/categories/${cat.id}`, { method: 'DELETE' });
      showToast('Category deleted');
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyKey('');
    }
  }

  async function handleSaveSubcategory(e) {
    e.preventDefault();
    setBusyKey('save-sub');
    try {
      if (subModal.mode === 'edit') {
        await apiFetch(`/admin/subcategories/${subModal.id}`, {
          method: 'PUT',
          body: JSON.stringify(subForm)
        });
        showToast('Subcategory updated');
      } else {
        await apiFetch('/admin/subcategories', {
          method: 'POST',
          body: JSON.stringify(subForm)
        });
        showToast('Subcategory created');
      }
      setSubModal(null);
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyKey('');
    }
  }

  async function handleToggleSubcategory(sub) {
    const nextActive = Number(sub.is_active ?? 1) === 1 ? 0 : 1;
    setBusyKey(`sub-toggle-${sub.id}`);
    try {
      await apiFetch(`/admin/subcategories/${sub.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ is_active: nextActive })
      });
      showToast(
        nextActive === 0
          ? `${sub.name} paused — hidden from website`
          : `${sub.name} resumed — now live`
      );
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyKey('');
    }
  }

  async function handleDeleteSubcategory(sub) {
    if (!window.confirm(`Delete subcategory "${sub.name}"?`)) return;
    setBusyKey(`sub-del-${sub.id}`);
    try {
      await apiFetch(`/admin/subcategories/${sub.id}`, { method: 'DELETE' });
      showToast('Subcategory deleted');
      await onRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusyKey('');
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Summary */}
      <div className="bg-white rounded-3xl border border-stone-200 p-5 sm:p-6 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-[#7A132B]">
            Full Catalog Control
          </p>
          <h2 className="text-xl font-bold text-[#121014] mt-0.5">
            Categories, Subcategories &amp; Services
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            Pause/resume any category (like Laser), edit images via URL or upload, and manage
            subcategories &amp; their services directly.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openNewCategory}
            className="inline-flex items-center gap-1.5 bg-[#7A132B] hover:bg-[#121014] text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-xs transition cursor-pointer"
          >
            <Plus className="w-4 h-4" /> New Category
          </button>
          <button
            type="button"
            onClick={() => openNewSubcategory()}
            className="inline-flex items-center gap-1.5 bg-[#121014] hover:bg-[#7A132B] text-white text-xs font-bold px-4 py-2.5 rounded-full shadow-xs transition cursor-pointer"
          >
            <FolderPlus className="w-4 h-4" /> New Subcategory
          </button>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <p className="text-[11px] font-bold uppercase text-gray-400">Categories</p>
          <p className="text-2xl font-extrabold text-[#121014] mt-1">{categories.length}</p>
        </div>
        <div className="bg-white rounded-2xl border border-emerald-200 p-4">
          <p className="text-[11px] font-bold uppercase text-emerald-600">Active (Live)</p>
          <p className="text-2xl font-extrabold text-emerald-700 mt-1">{activeCatsCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-amber-200 p-4">
          <p className="text-[11px] font-bold uppercase text-amber-600">Paused (Hidden)</p>
          <p className="text-2xl font-extrabold text-amber-700 mt-1">{pausedCatsCount}</p>
        </div>
        <div className="bg-white rounded-2xl border border-stone-200 p-4">
          <p className="text-[11px] font-bold uppercase text-gray-400">Subcategories</p>
          <p className="text-2xl font-extrabold text-[#121014] mt-1">{totalSubsCount}</p>
        </div>
      </div>

      {/* Category Cards */}
      <div className="space-y-4">
        {categories.map((cat) => {
          const isActive = Number(cat.is_active ?? 1) === 1;
          const subs = cat.subcategories || [];
          const catServices = services.filter((s) => Number(s.category_id) === Number(cat.id));
          const isExpanded = expandedCatId === cat.id;
          const activeSubFilter = selectedSubFilterByCat[cat.id] || 'all';
          const visibleServices =
            activeSubFilter === 'all'
              ? catServices
              : catServices.filter((s) => String(s.subcategory_id) === String(activeSubFilter));

          return (
            <div
              key={cat.id}
              className={`bg-white rounded-3xl border shadow-2xs overflow-hidden transition ${
                isActive ? 'border-stone-200' : 'border-amber-300 bg-amber-50/20'
              }`}
            >
              {/* Category Header Row */}
              <div className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <img
                    src={
                      cat.image ||
                      'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=300&q=80'
                    }
                    alt={cat.name}
                    className={`w-16 h-16 rounded-2xl object-cover shrink-0 border ${
                      isActive ? 'border-rose-100' : 'border-amber-300 grayscale opacity-75'
                    }`}
                  />
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base sm:text-lg font-extrabold text-[#121014] truncate">
                        {cat.name}
                      </h3>
                      <span
                        className={`text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full ${
                          isActive
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-300'
                        }`}
                      >
                        {isActive ? 'Active' : 'Paused • Hidden'}
                      </span>
                      <span className="text-[11px] text-gray-400 font-semibold">
                        Order #{cat.sort_order || 0}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 line-clamp-1">
                      {cat.description || `Slug: ${cat.slug}`}
                    </p>
                    <p className="text-[11px] font-bold text-[#7A132B]">
                      {subs.length} Subcategories • {catServices.length} Services
                    </p>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={busyKey === `cat-toggle-${cat.id}`}
                    onClick={() => handleToggleCategory(cat)}
                    className={`inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-xl border transition cursor-pointer ${
                      isActive
                        ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                        : 'bg-emerald-600 hover:bg-emerald-700 text-white border-emerald-600'
                    }`}
                  >
                    {busyKey === `cat-toggle-${cat.id}` ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : isActive ? (
                      <PauseCircle className="w-3.5 h-3.5" />
                    ) : (
                      <PlayCircle className="w-3.5 h-3.5" />
                    )}
                    {isActive ? 'Pause' : 'Resume'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditCategory(cat)}
                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl bg-stone-100 hover:bg-stone-200 text-[#121014] cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </button>

                  <button
                    type="button"
                    onClick={() => openNewSubcategory(cat.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#7A132B] cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Subcategory
                  </button>

                  <button
                    type="button"
                    onClick={() => onCreateServiceIn(cat.id, '')}
                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl bg-[#121014] hover:bg-[#7A132B] text-white cursor-pointer"
                  >
                    <Scissors className="w-3.5 h-3.5" /> + Service
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandedCatId(isExpanded ? null : cat.id)}
                    className="inline-flex items-center gap-1 text-xs font-bold px-3 py-2 rounded-xl border border-stone-200 hover:bg-stone-50 text-gray-700 cursor-pointer"
                  >
                    {isExpanded ? (
                      <>
                        Hide Services <ChevronUp className="w-3.5 h-3.5" />
                      </>
                    ) : (
                      <>
                        Services ({catServices.length}) <ChevronDown className="w-3.5 h-3.5" />
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={busyKey === `cat-del-${cat.id}`}
                    onClick={() => handleDeleteCategory(cat)}
                    aria-label="Delete category"
                    className="p-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Subcategories Strip inside Category */}
              <div className="px-4 sm:px-5 pb-4 border-t border-stone-100 pt-3.5 bg-stone-50/40 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-extrabold uppercase tracking-wider text-gray-500 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#7A132B]" />
                    Subcategories in {cat.name} ({subs.length})
                  </p>
                </div>

                {subs.length === 0 ? (
                  <p className="text-xs text-gray-400">
                    No subcategories yet. Click &ldquo;+ Subcategory&rdquo; to add one.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                    {subs.map((sub) => {
                      const subActive = Number(sub.is_active ?? 1) === 1;
                      const subServicesCount = catServices.filter(
                        (s) => Number(s.subcategory_id) === Number(sub.id)
                      ).length;
                      const isSubSelected =
                        isExpanded && String(activeSubFilter) === String(sub.id);

                      return (
                        <div
                          key={sub.id}
                          className={`rounded-2xl border p-3 bg-white flex items-center gap-3 transition ${
                            !subActive
                              ? 'border-amber-300 bg-amber-50/30'
                              : isSubSelected
                              ? 'border-[#7A132B] ring-1 ring-rose-200'
                              : 'border-stone-200/80'
                          }`}
                        >
                          <img
                            src={
                              sub.image ||
                              cat.image ||
                              'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=200&q=80'
                            }
                            alt={sub.name}
                            className={`w-12 h-12 rounded-xl object-cover shrink-0 border ${
                              subActive ? 'border-rose-100' : 'border-amber-200 grayscale opacity-70'
                            }`}
                          />

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs font-bold text-[#121014] truncate">{sub.name}</p>
                              {!subActive && (
                                <span className="text-[9px] font-extrabold uppercase bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                                  Paused
                                </span>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                setExpandedCatId(cat.id);
                                setSelectedSubFilterByCat((prev) => ({
                                  ...prev,
                                  [cat.id]: String(sub.id)
                                }));
                              }}
                              className="text-[11px] font-semibold text-[#7A132B] hover:underline cursor-pointer"
                            >
                              {subServicesCount} service{subServicesCount === 1 ? '' : 's'} →
                            </button>

                            <div className="flex items-center gap-1.5 mt-1.5">
                              <button
                                type="button"
                                disabled={busyKey === `sub-toggle-${sub.id}`}
                                onClick={() => handleToggleSubcategory(sub)}
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-md cursor-pointer ${
                                  subActive
                                    ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                    : 'bg-emerald-600 text-white hover:bg-emerald-700'
                                }`}
                              >
                                {subActive ? 'Pause' : 'Resume'}
                              </button>
                              <button
                                type="button"
                                onClick={() => openEditSubcategory(sub)}
                                className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-stone-100 hover:bg-stone-200 text-gray-700 cursor-pointer"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => onCreateServiceIn(cat.id, sub.id)}
                                className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-rose-50 hover:bg-rose-100 text-[#7A132B] cursor-pointer"
                              >
                                + Service
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteSubcategory(sub)}
                                className="text-[10px] font-bold px-1.5 py-0.5 rounded-md text-red-600 hover:bg-red-50 cursor-pointer ml-auto"
                                title="Delete subcategory"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Expandable Services Panel scoped ONLY to this Category / Subcategory */}
              {isExpanded && (
                <div className="px-4 sm:px-5 py-4 border-t border-rose-100 bg-white space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedSubFilterByCat((prev) => ({ ...prev, [cat.id]: 'all' }))
                        }
                        className={`text-[11px] font-bold px-3 py-1 rounded-full cursor-pointer ${
                          activeSubFilter === 'all'
                            ? 'bg-[#7A132B] text-white'
                            : 'bg-stone-100 text-gray-700 hover:bg-stone-200'
                        }`}
                      >
                        All {cat.name} ({catServices.length})
                      </button>
                      {subs.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() =>
                            setSelectedSubFilterByCat((prev) => ({
                              ...prev,
                              [cat.id]: String(sub.id)
                            }))
                          }
                          className={`text-[11px] font-bold px-3 py-1 rounded-full cursor-pointer ${
                            String(activeSubFilter) === String(sub.id)
                              ? 'bg-[#7A132B] text-white'
                              : 'bg-stone-100 text-gray-700 hover:bg-stone-200'
                          }`}
                        >
                          {sub.name}
                        </button>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        onCreateServiceIn(cat.id, activeSubFilter === 'all' ? '' : activeSubFilter)
                      }
                      className="text-xs font-bold text-[#7A132B] hover:underline cursor-pointer"
                    >
                      + Add Service Here
                    </button>
                  </div>

                  {visibleServices.length === 0 ? (
                    <p className="text-xs text-gray-400 py-4 text-center">
                      No services in this selection yet.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[420px] overflow-y-auto pr-1">
                      {visibleServices.map((svc) => {
                        const svcActive = Number(svc.is_active ?? 1) === 1;
                        return (
                          <div
                            key={svc.id}
                            className={`flex items-center gap-3 p-2.5 rounded-2xl border ${
                              svcActive
                                ? 'border-stone-200 bg-stone-50/40'
                                : 'border-amber-200 bg-amber-50/30'
                            }`}
                          >
                            <img
                              src={svc.image}
                              alt={svc.name}
                              className={`w-12 h-12 rounded-xl object-cover shrink-0 ${
                                svcActive ? '' : 'grayscale opacity-70'
                              }`}
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-bold text-[#121014] truncate">{svc.name}</p>
                              <p className="text-[11px] text-gray-500">
                                ₹{svc.price}{' '}
                                {svc.original_price > svc.price && (
                                  <span className="line-through text-gray-400">
                                    ₹{svc.original_price}
                                  </span>
                                )}{' '}
                                • {svc.duration_mins}m
                                {!svcActive && (
                                  <span className="ml-1.5 text-amber-700 font-bold">(Paused)</span>
                                )}
                              </p>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onToggleServiceActive(svc)}
                                className={`text-[10px] font-bold px-2 py-1 rounded-lg cursor-pointer ${
                                  svcActive
                                    ? 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                    : 'bg-emerald-600 text-white'
                                }`}
                              >
                                {svcActive ? 'Pause' : 'Resume'}
                              </button>
                              <button
                                type="button"
                                onClick={() => onEditService(svc)}
                                className="p-1.5 rounded-lg bg-white border border-stone-200 hover:bg-stone-100 text-gray-700 cursor-pointer"
                                title="Edit service"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeleteService(svc.id)}
                                className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 cursor-pointer"
                                title="Delete service"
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
              )}
            </div>
          );
        })}
      </div>

      {/* ================= CATEGORY CREATE / EDIT MODAL ================= */}
      {catModal && (
        <div
          onClick={() => setCatModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveCategory}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#121014]">
                {catModal.mode === 'edit' ? 'Edit Category' : 'Create New Category'}
              </h3>
              <button
                type="button"
                onClick={() => setCatModal(null)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-gray-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-600 block mb-1">Category Name *</label>
              <input
                type="text"
                required
                value={catForm.name}
                onChange={(e) => setCatForm({ ...catForm, name: e.target.value })}
                placeholder="e.g. Salon, Spa, Laser, Hair Studio"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#7A132B]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-600 block">
                Category Image (Paste Image Link OR Upload)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={catForm.image}
                  onChange={(e) => setCatForm({ ...catForm, image: e.target.value })}
                  placeholder="https://res.cloudinary.com/... or image URL"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
                />
                <label className="inline-flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-[#7A132B] text-xs font-bold px-3.5 py-2.5 rounded-xl cursor-pointer shrink-0">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], setCatForm)}
                  />
                </label>
              </div>
              {catForm.image && (
                <div className="flex items-center gap-3 p-2 rounded-xl bg-stone-50 border border-stone-200">
                  <img
                    src={catForm.image}
                    alt="Category preview"
                    className="w-14 h-14 rounded-xl object-cover"
                  />
                  <span className="text-[11px] text-gray-500 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5" /> Live Category Preview
                  </span>
                </div>
              )}
            </div>

            <div>
              <label className="text-xs font-bold text-gray-600 block mb-1">Description</label>
              <textarea
                rows={2}
                value={catForm.description}
                onChange={(e) => setCatForm({ ...catForm, description: e.target.value })}
                placeholder="Short description shown on category page"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Sort Order</label>
                <input
                  type="number"
                  value={catForm.sort_order}
                  onChange={(e) => setCatForm({ ...catForm, sort_order: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs"
                />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 text-xs font-bold text-gray-700 bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 w-full cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(catForm.is_active)}
                    onChange={(e) => setCatForm({ ...catForm, is_active: e.target.checked })}
                  />
                  Active (Show on Website)
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={busyKey === 'save-cat' || uploading}
              className="w-full bg-[#7A132B] hover:bg-[#121014] disabled:opacity-60 text-white text-xs font-bold py-3 rounded-xl cursor-pointer transition"
            >
              {busyKey === 'save-cat'
                ? 'Saving...'
                : catModal.mode === 'edit'
                ? 'Save Category Changes'
                : 'Create Category'}
            </button>
          </form>
        </div>
      )}

      {/* ================= SUBCATEGORY CREATE / EDIT MODAL ================= */}
      {subModal && (
        <div
          onClick={() => setSubModal(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={handleSaveSubcategory}
            className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#121014]">
                {subModal.mode === 'edit' ? 'Edit Subcategory' : 'Create New Subcategory'}
              </h3>
              <button
                type="button"
                onClick={() => setSubModal(null)}
                className="p-1.5 rounded-full hover:bg-stone-100 text-gray-500 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-600 block mb-1">
                Parent Category *
              </label>
              <select
                required
                value={subForm.category_id}
                onChange={(e) => setSubForm({ ...subForm, category_id: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 bg-white text-sm focus:outline-none focus:border-[#7A132B]"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {Number(c.is_active ?? 1) === 0 ? '(Paused)' : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-bold text-gray-600 block mb-1">
                Subcategory Name *
              </label>
              <input
                type="text"
                required
                value={subForm.name}
                onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
                placeholder="e.g. Waxing, Botox & Hair Treatments, Threading"
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-sm focus:outline-none focus:border-[#7A132B]"
              />
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-gray-600 block">
                Subcategory Image (Paste Image Link OR Upload)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={subForm.image}
                  onChange={(e) => setSubForm({ ...subForm, image: e.target.value })}
                  placeholder="https://res.cloudinary.com/... or image URL"
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs focus:outline-none focus:border-[#7A132B]"
                />
                <label className="inline-flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 text-[#7A132B] text-xs font-bold px-3.5 py-2.5 rounded-xl cursor-pointer shrink-0">
                  {uploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  Upload
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleImageUpload(e.target.files?.[0], setSubForm)}
                  />
                </label>
              </div>
              {subForm.image && (
                <div className="flex items-center gap-3 p-2 rounded-xl bg-stone-50 border border-stone-200">
                  <img
                    src={subForm.image}
                    alt="Subcategory preview"
                    className="w-14 h-14 rounded-full object-cover"
                  />
                  <span className="text-[11px] text-gray-500 flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5" /> Live Subcategory Preview
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-bold text-gray-600 block mb-1">Sort Order</label>
                <input
                  type="number"
                  value={subForm.sort_order}
                  onChange={(e) => setSubForm({ ...subForm, sort_order: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 text-xs"
                />
              </div>
              <div className="flex items-end">
                <label className="flex items-center gap-2 text-xs font-bold text-gray-700 bg-stone-50 border border-stone-200 rounded-xl px-3.5 py-2.5 w-full cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(subForm.is_active)}
                    onChange={(e) => setSubForm({ ...subForm, is_active: e.target.checked })}
                  />
                  Active (Show on Website)
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={busyKey === 'save-sub' || uploading}
              className="w-full bg-[#7A132B] hover:bg-[#121014] disabled:opacity-60 text-white text-xs font-bold py-3 rounded-xl cursor-pointer transition"
            >
              {busyKey === 'save-sub'
                ? 'Saving...'
                : subModal.mode === 'edit'
                ? 'Save Subcategory Changes'
                : 'Create Subcategory'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
