'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from '@/components/Sidebar';
import {
  getAssetImageUrl,
  ASSET_CATEGORY_LABELS,
  ASSET_STATUS_META,
  ASSET_STOCK_PRESETS,
  hasOriginalImage,
  getOverdueDays,
  downloadCsvFile,
} from '@/lib/assetHelpers';
import {
  Plus,
  Search,
  Trash2,
  Edit,
  Wrench,
  UserCheck,
  Clock,
  X,
  Layers,
  AlertCircle,
  CheckCircle2,
  Calendar,
  History,
  Download,
  RefreshCw,
  LayoutGrid,
  List,
  Upload,
  MapPin,
  Hash,
  Box,
  RotateCcw,
  Sparkles,
  Camera,
  Image as ImageIcon,
  Link2,
} from 'lucide-react';

export default function AdminAssetInventory() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Tab: 'inventory', 'checkouts', 'maintenance', 'activity'
  const [activeTab, setActiveTab] = useState('inventory');
  const [viewMode, setViewMode] = useState('grid');

  // Data states
  const [assets, setAssets] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [checkouts, setCheckouts] = useState([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState([]);
  const [activityLogs, setActivityLogs] = useState([]);

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [imageFilter, setImageFilter] = useState('all'); // 'all' | 'original' | 'stock'

  // Original Image Options state inside Add/Edit Modal & Quick Photo Modal
  const [imageSourceMode, setImageSourceMode] = useState('upload'); // 'upload' | 'url' | 'preset' | 'auto'
  const [showPhotoModal, setShowPhotoModal] = useState(false);
  const [photoModalAsset, setPhotoModalAsset] = useState(null);
  const [photoModalUrl, setPhotoModalUrl] = useState('');
  const [savingPhotoModal, setSavingPhotoModal] = useState(false);

  // Modal: Asset Add/Edit
  const [showAssetModal, setShowAssetModal] = useState(false);
  const [isEditingAsset, setIsEditingAsset] = useState(false);
  const [savingAsset, setSavingAsset] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [assetId, setAssetId] = useState('');
  const [assetName, setAssetName] = useState('');
  const [assetCategory, setAssetCategory] = useState('PHOTOGRAPHY_VIDEO');
  const [assetSerial, setAssetSerial] = useState('');
  const [assetModel, setAssetModel] = useState('');
  const [assetLocation, setAssetLocation] = useState('');
  const [assetNotes, setAssetNotes] = useState('');
  const [assetImageUrl, setAssetImageUrl] = useState('');

  // Modal: Manual Checkout
  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [selectedAsset, setSelectedAsset] = useState(null);
  const [checkoutUserId, setCheckoutUserId] = useState('');
  const [expectedReturnDate, setExpectedReturnDate] = useState('');
  const [checkoutNotes, setCheckoutNotes] = useState('');

  // Modal: Asset History Timeline
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historyAsset, setHistoryAsset] = useState(null);
  const [assetHistoryLogs, setAssetHistoryLogs] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  // Modal: Send to Maintenance
  const [showMaintenanceModal, setShowMaintenanceModal] = useState(false);
  const [maintenanceAsset, setMaintenanceAsset] = useState(null);
  const [maintenanceIssue, setMaintenanceIssue] = useState('');
  const [maintenanceCost, setMaintenanceCost] = useState('');
  const [maintenanceNotes, setMaintenanceNotes] = useState('');

  // Modal: Resolve Maintenance
  const [showResolveModal, setShowResolveModal] = useState(false);
  const [resolveLog, setResolveLog] = useState(null);
  const [resolveCost, setResolveCost] = useState('');
  const [resolveNotes, setResolveNotes] = useState('');
  const [retireAsset, setRetireAsset] = useState(false);

  // Image Lightbox
  const [previewAsset, setPreviewAsset] = useState(null);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.push('/login');
    } else {
      const parsedUser = JSON.parse(storedUser);
      const isAdmin = ['SUPER_ADMIN', 'ADMIN'].includes(parsedUser.role);
      if (!isAdmin) {
        router.push('/');
      } else {
        setUser(parsedUser);
      }
    }
  }, [router]);

  useEffect(() => {
    if (user) {
      fetchData();
    }
  }, [user]);

  const showToastSuccess = (msg) => {
    setSuccess(msg);
    setTimeout(() => setSuccess(''), 4500);
  };

  const fetchData = async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const [assetsRes, checkoutsRes, maintenanceRes, usersRes] = await Promise.all([
        fetch(`/api/assets?t=${Date.now()}`),
        fetch(`/api/assets/checkouts?t=${Date.now()}`),
        fetch(`/api/assets/maintenance?t=${Date.now()}`),
        fetch(`/api/users?t=${Date.now()}`),
      ]);

      const [assetsData, checkoutsData, maintenanceData, usersData] = await Promise.all([
        assetsRes.json(),
        checkoutsRes.json(),
        maintenanceRes.json(),
        usersRes.json(),
      ]);

      if (assetsRes.ok) setAssets(assetsData);
      if (checkoutsRes.ok) {
        setCheckouts(checkoutsData.filter((c) => c.status === 'ACTIVE'));
        setActivityLogs(checkoutsData);
      }
      if (maintenanceRes.ok) setMaintenanceLogs(maintenanceData);
      if (usersRes.ok) setEmployees(usersData.filter((e) => e.status === 'ACTIVE'));
    } catch (err) {
      setError('Failed to refresh inventory data: ' + err.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const handleOpenAddAsset = () => {
    setIsEditingAsset(false);
    setAssetId('');
    setAssetName('');
    setAssetCategory('PHOTOGRAPHY_VIDEO');
    setAssetSerial('');
    setAssetModel('');
    setAssetLocation('Studio A');
    setAssetNotes('');
    setAssetImageUrl('');
    setImageSourceMode('upload');
    setShowAssetModal(true);
  };

  const handleOpenEditAsset = (asset) => {
    setIsEditingAsset(true);
    setAssetId(asset.id);
    setAssetName(asset.name);
    setAssetCategory(asset.category);
    setAssetSerial(asset.serialNumber || '');
    setAssetModel(asset.modelNumber || '');
    setAssetLocation(asset.location || '');
    setAssetNotes(asset.notes || '');
    setAssetImageUrl(asset.imageUrl || '');
    setImageSourceMode(asset.imageUrl ? 'url' : 'upload');
    setShowAssetModal(true);
  };

  const uploadAssetFile = async (file) => {
    if (!file) return null;
    setUploadingPhoto(true);
    setError('');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Image upload failed');
      return data.url;
    } catch (err) {
      setError('Photo upload failed: ' + err.message);
      return null;
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleAssetImageUpload = async (e) => {
    const file = e.target.files?.[0];
    const url = await uploadAssetFile(file);
    if (url) {
      setAssetImageUrl(url);
    }
  };

  const handleOpenQuickPhoto = (asset) => {
    setPhotoModalAsset(asset);
    setPhotoModalUrl(asset.imageUrl || '');
    setImageSourceMode(asset.imageUrl ? 'url' : 'upload');
    setShowPhotoModal(true);
  };

  const handleQuickPhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    const url = await uploadAssetFile(file);
    if (url) {
      setPhotoModalUrl(url);
    }
  };

  const handleSaveQuickPhoto = async (e) => {
    e.preventDefault();
    if (!photoModalAsset) return;
    setSavingPhotoModal(true);
    setError('');
    try {
      const res = await fetch(`/api/assets/${photoModalAsset.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageUrl: photoModalUrl.trim() ? photoModalUrl.trim() : null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update asset photo');
      showToastSuccess(
        photoModalUrl.trim()
          ? `Original image updated for "${photoModalAsset.name}".`
          : `Reverted "${photoModalAsset.name}" to auto category thumbnail.`
      );
      setShowPhotoModal(false);
      fetchData(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingPhotoModal(false);
    }
  };

  const handleSaveAsset = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSavingAsset(true);
    const endpoint = isEditingAsset ? `/api/assets/${assetId}` : '/api/assets';
    const method = isEditingAsset ? 'PUT' : 'POST';
    try {
      const res = await fetch(endpoint, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: assetName,
          category: assetCategory,
          serialNumber: assetSerial,
          modelNumber: assetModel,
          location: assetLocation,
          imageUrl: assetImageUrl || null,
          notes: assetNotes,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToastSuccess(isEditingAsset ? 'Asset specification updated.' : 'New asset added to catalog.');
        setShowAssetModal(false);
        fetchData(true);
      } else {
        throw new Error(data.error || 'Failed to save asset');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingAsset(false);
    }
  };

  const handleDeleteAsset = async (id, name) => {
    if (!confirm(`Are you sure you want to permanently delete "${name}"?`)) return;
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/assets/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (res.ok) {
        showToastSuccess(`"${name}" removed from inventory.`);
        fetchData(true);
      } else {
        throw new Error(data.error || 'Failed to delete asset');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleOpenCheckout = (asset) => {
    setSelectedAsset(asset);
    setCheckoutUserId(employees[0]?.id || '');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    setExpectedReturnDate(tomorrow.toISOString().split('T')[0]);
    setCheckoutNotes('');
    setShowCheckoutModal(true);
  };

  const handleCheckout = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/assets/checkouts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assetId: selectedAsset.id,
          userId: checkoutUserId,
          expectedReturnAt: expectedReturnDate,
          checkoutNotes,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToastSuccess(`Assigned "${selectedAsset.name}" successfully.`);
        setShowCheckoutModal(false);
        fetchData(true);
      } else {
        throw new Error(data.error || 'Failed to assign asset');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleForceReturn = async (checkoutId, name) => {
    if (!confirm(`Mark "${name}" as returned immediately?`)) return;
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/assets/checkouts/${checkoutId}/return`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ returnNotes: 'Checked in by Admin override' }),
      });
      const data = await res.json();
      if (res.ok) {
        showToastSuccess(`"${name}" marked returned and available.`);
        fetchData(true);
      } else {
        throw new Error(data.error || 'Failed to check in asset');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleOpenMaintenance = (asset) => {
    setMaintenanceAsset(asset);
    setMaintenanceIssue('');
    setMaintenanceCost('');
    setMaintenanceNotes('');
    setShowMaintenanceModal(true);
  };

  const handleMaintenance = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await fetch('/api/assets/maintenance', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          assetId: maintenanceAsset.id,
          issue: maintenanceIssue,
          cost: maintenanceCost ? parseFloat(maintenanceCost) : null,
          notes: maintenanceNotes,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToastSuccess(`"${maintenanceAsset.name}" moved to maintenance.`);
        setShowMaintenanceModal(false);
        fetchData(true);
      } else {
        throw new Error(data.error || 'Failed to log maintenance');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleOpenResolve = (log) => {
    setResolveLog(log);
    setResolveCost(log.cost || '');
    setResolveNotes('');
    setRetireAsset(false);
    setShowResolveModal(true);
  };

  const handleResolve = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    try {
      const res = await fetch(`/api/assets/maintenance/${resolveLog.id}/resolve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          cost: resolveCost,
          notes: resolveNotes,
          retireAsset,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        showToastSuccess(retireAsset ? 'Asset permanently retired from service.' : 'Repair resolved — asset restored to Available.');
        setShowResolveModal(false);
        fetchData(true);
      } else {
        throw new Error(data.error || 'Failed to resolve maintenance');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleOpenHistory = async (asset) => {
    setHistoryAsset(asset);
    setHistoryLoading(true);
    setShowHistoryModal(true);
    setAssetHistoryLogs([]);
    try {
      const [checkoutsRes, repairsRes] = await Promise.all([
        fetch(`/api/assets/checkouts?assetId=${asset.id}&t=${Date.now()}`),
        fetch(`/api/assets/maintenance?assetId=${asset.id}&t=${Date.now()}`),
      ]);
      const [checkoutsData, repairsData] = await Promise.all([checkoutsRes.json(), repairsRes.json()]);

      const merged = [];
      if (checkoutsRes.ok && Array.isArray(checkoutsData)) {
        checkoutsData.forEach((c) => {
          merged.push({
            type: 'CHECKOUT',
            timestamp: new Date(c.checkedOutAt),
            user: c.user?.name || 'Employee',
            notes: c.checkoutNotes,
            expectedReturn: c.expectedReturnAt ? new Date(c.expectedReturnAt) : null,
            status: c.status,
          });
          if (c.returnedAt) {
            merged.push({
              type: 'RETURN',
              timestamp: new Date(c.returnedAt),
              user: c.user?.name || 'Employee',
              notes: c.returnNotes,
            });
          }
        });
      }

      if (repairsRes.ok && Array.isArray(repairsData)) {
        repairsData.forEach((r) => {
          merged.push({
            type: 'REPAIR_START',
            timestamp: new Date(r.sentAt),
            issue: r.issue,
            cost: r.cost,
            notes: r.notes,
            status: r.status,
          });
          if (r.resolvedAt) {
            merged.push({
              type: 'REPAIR_RESOLVE',
              timestamp: new Date(r.resolvedAt),
              issue: r.issue,
              cost: r.cost,
              notes: r.notes,
            });
          }
        });
      }

      merged.sort((a, b) => b.timestamp - a.timestamp);
      setAssetHistoryLogs(merged);
    } catch (err) {
      console.error('Failed to fetch history:', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleExportActivityCSV = () => {
    if (activityLogs.length === 0) return;
    downloadCsvFile(
      `Studio_Asset_Activity_Report_${new Date().toISOString().split('T')[0]}.csv`,
      ['Asset Name', 'Category', 'Serial Number', 'Employee Name', 'Checkout Date', 'Checkout Notes', 'Return Date', 'Return Notes', 'Status'],
      activityLogs.map((log) => [
        log.asset?.name,
        ASSET_CATEGORY_LABELS[log.asset?.category] || 'Miscellaneous',
        log.asset?.serialNumber || 'N/A',
        log.user?.name,
        new Date(log.checkedOutAt).toLocaleDateString(),
        log.checkoutNotes || 'N/A',
        log.returnedAt ? new Date(log.returnedAt).toLocaleDateString() : 'N/A',
        log.returnNotes || 'N/A',
        log.status,
      ])
    );
  };

  const handleExportCatalogCSV = () => {
    if (filteredAssets.length === 0) return;
    downloadCsvFile(
      `Studio_Asset_Catalog_${new Date().toISOString().split('T')[0]}.csv`,
      ['Asset Name', 'Category', 'Model Number', 'Serial Number', 'Location', 'Status', 'Notes'],
      filteredAssets.map((a) => [
        a.name,
        ASSET_CATEGORY_LABELS[a.category] || 'Miscellaneous',
        a.modelNumber || 'N/A',
        a.serialNumber || 'N/A',
        a.location || 'Studio',
        a.status,
        a.notes || '',
      ])
    );
  };

  const filteredAssets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return assets.filter((asset) => {
      const matchesCategory = categoryFilter === 'all' || asset.category === categoryFilter;
      const matchesStatus = statusFilter === 'all' || asset.status === statusFilter;
      const hasOrig = hasOriginalImage(asset);
      const matchesImage =
        imageFilter === 'all' ||
        (imageFilter === 'original' && hasOrig) ||
        (imageFilter === 'stock' && !hasOrig);
      const matchesSearch =
        q === '' ||
        (asset.name || '').toLowerCase().includes(q) ||
        (asset.serialNumber || '').toLowerCase().includes(q) ||
        (asset.modelNumber || '').toLowerCase().includes(q) ||
        (asset.location || '').toLowerCase().includes(q) ||
        (asset.notes || '').toLowerCase().includes(q);

      return matchesCategory && matchesStatus && matchesImage && matchesSearch;
    });
  }, [assets, categoryFilter, statusFilter, imageFilter, searchQuery]);

  const activeRepairs = useMemo(
    () => maintenanceLogs.filter((m) => m.status === 'UNDER_REPAIR'),
    [maintenanceLogs]
  );

  const overdueCount = useMemo(
    () => checkouts.filter((c) => getOverdueDays(c.expectedReturnAt) > 0).length,
    [checkouts]
  );

  const stats = useMemo(() => {
    const total = assets.length;
    const available = assets.filter((a) => a.status === 'AVAILABLE').length;
    const checkedOut = assets.filter((a) => a.status === 'CHECKED_OUT').length;
    const repair = assets.filter((a) => a.status === 'UNDER_MAINTENANCE').length;
    const retired = assets.filter((a) => a.status === 'RETIRED').length;
    const originalPhotos = assets.filter((a) => hasOriginalImage(a)).length;
    return {
      total,
      available,
      checkedOut,
      repair,
      retired,
      originalPhotos,
      availPct: total > 0 ? Math.round((available / total) * 100) : 0,
      outPct: total > 0 ? Math.round((checkedOut / total) * 100) : 0,
      repairPct: total > 0 ? Math.round((repair / total) * 100) : 0,
    };
  }, [assets]);

  const hasActiveFilters = searchQuery.trim() !== '' || categoryFilter !== 'all' || statusFilter !== 'all' || imageFilter !== 'all';

  const clearFilters = () => {
    setSearchQuery('');
    setCategoryFilter('all');
    setStatusFilter('all');
    setImageFilter('all');
  };

  if (!user) return null;

  return (
    <div className="flex min-h-screen bg-[var(--bg-primary)]">
      <Sidebar />

      <main className="flex-1 flex flex-col min-h-screen overflow-x-hidden">
        {/* Sticky Apple Vibrancy Header */}
        <header className="h-16 min-h-16 border-b border-[var(--glass-border)] px-4 lg:px-8 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-10">
          <div className="min-w-0">
            <h2 className="text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-tight truncate">
              Asset Inventory Control
            </h2>
            <p className="text-[11px] text-[var(--text-muted)] truncate">
              Catalog studio equipment, track checkouts, and manage repairs
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => fetchData(true)}
              disabled={refreshing}
              title="Refresh Inventory"
              className="p-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--glass-border-h)] transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
            </button>

            <button
              type="button"
              onClick={handleExportCatalogCSV}
              disabled={filteredAssets.length === 0}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--glass-border-h)] text-xs font-semibold transition-all cursor-pointer disabled:opacity-40"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Catalog</span>
            </button>

            <button
              type="button"
              onClick={handleOpenAddAsset}
              className="bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white keep-white text-xs font-semibold py-2 px-4 rounded-xl shadow-[var(--shadow-sm)] hover:opacity-95 active:scale-[0.98] transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Asset</span>
            </button>
          </div>
        </header>

        {/* Main Content */}
        <div className="p-4 sm:p-6 lg:p-8 space-y-6 flex-1 max-w-[1600px] w-full mx-auto">
          {/* Status Alerts */}
          {error && (
            <div
              role="alert"
              className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-red-500/10 border border-red-500/25 text-[var(--danger)] text-xs font-medium animate-slide-up"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
              <button type="button" onClick={() => setError('')} className="p-1 rounded-lg hover:bg-red-500/10 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {success && (
            <div
              role="status"
              className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 text-[var(--success)] text-xs font-medium animate-slide-up"
            >
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
                <span>{success}</span>
              </div>
              <button type="button" onClick={() => setSuccess('')} className="p-1 rounded-lg hover:bg-emerald-500/10 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Actionable KPI Summary Grid + Fleet Utilization Bar */}
          <div className="space-y-3">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
              <button
                type="button"
                onClick={() => {
                  setActiveTab('inventory');
                  setStatusFilter('all');
                }}
                className={`text-left glass-panel p-4 sm:p-5 rounded-2xl flex items-center justify-between transition-all hover:border-[var(--glass-border-h)] cursor-pointer ${
                  activeTab === 'inventory' && statusFilter === 'all' ? 'ring-1 ring-[var(--primary)]' : ''
                }`}
              >
                <div>
                  <span className="text-[11px] text-[var(--text-muted)] font-semibold">Total Assets</span>
                  <h3 className="text-2xl font-bold text-[var(--text-primary)] mt-1 tabular-nums">{stats.total}</h3>
                  <p className="text-[10px] text-[var(--text-muted)] mt-1">Across all categories</p>
                </div>
                <div className="h-11 w-11 bg-[var(--primary-soft)] text-[var(--primary)] flex items-center justify-center rounded-2xl flex-shrink-0">
                  <Layers className="w-5 h-5" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setActiveTab('inventory');
                  setStatusFilter('AVAILABLE');
                }}
                className={`text-left glass-panel p-4 sm:p-5 rounded-2xl flex items-center justify-between transition-all hover:border-[var(--glass-border-h)] cursor-pointer ${
                  activeTab === 'inventory' && statusFilter === 'AVAILABLE' ? 'ring-1 ring-emerald-500' : ''
                }`}
              >
                <div>
                  <span className="text-[11px] text-[var(--text-muted)] font-semibold">Available Ready</span>
                  <h3 className="text-2xl font-bold text-emerald-500 mt-1 tabular-nums">{stats.available}</h3>
                  <p className="text-[10px] text-[var(--text-muted)] mt-1 tabular-nums">{stats.availPct}% of catalog</p>
                </div>
                <div className="h-11 w-11 bg-emerald-500/12 text-emerald-500 flex items-center justify-center rounded-2xl flex-shrink-0">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('checkouts')}
                className={`text-left glass-panel p-4 sm:p-5 rounded-2xl flex items-center justify-between transition-all hover:border-[var(--glass-border-h)] cursor-pointer ${
                  activeTab === 'checkouts' ? 'ring-1 ring-amber-500' : ''
                }`}
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-[11px] text-[var(--text-muted)] font-semibold">Checked Out</span>
                    {overdueCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-red-500/15 text-[var(--danger)] text-[9px] font-bold tabular-nums">
                        {overdueCount} late
                      </span>
                    )}
                  </div>
                  <h3 className="text-2xl font-bold text-amber-500 mt-1 tabular-nums">{stats.checkedOut}</h3>
                  <p className="text-[10px] text-[var(--text-muted)] mt-1 tabular-nums">{stats.outPct}% deployed</p>
                </div>
                <div className="h-11 w-11 bg-amber-500/12 text-amber-500 flex items-center justify-center rounded-2xl flex-shrink-0">
                  <Clock className="w-5 h-5" />
                </div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('maintenance')}
                className={`text-left glass-panel p-4 sm:p-5 rounded-2xl flex items-center justify-between transition-all hover:border-[var(--glass-border-h)] cursor-pointer ${
                  activeTab === 'maintenance' ? 'ring-1 ring-red-500' : ''
                }`}
              >
                <div>
                  <span className="text-[11px] text-[var(--text-muted)] font-semibold">In Maintenance</span>
                  <h3 className="text-2xl font-bold text-[var(--danger)] mt-1 tabular-nums">{stats.repair}</h3>
                  <p className="text-[10px] text-[var(--text-muted)] mt-1 tabular-nums">{activeRepairs.length} open tickets</p>
                </div>
                <div className="h-11 w-11 bg-red-500/12 text-[var(--danger)] flex items-center justify-center rounded-2xl flex-shrink-0">
                  <Wrench className="w-5 h-5" />
                </div>
              </button>
            </div>

            {stats.total > 0 && (
              <div className="glass-panel px-4 py-2.5 rounded-2xl flex flex-wrap items-center gap-4">
                <span className="text-[11px] font-semibold text-[var(--text-muted)]">Fleet Distribution</span>
                <div className="flex-1 min-w-[180px] h-2 rounded-full bg-[var(--bg-subtle)] overflow-hidden flex">
                  <div style={{ width: `${stats.availPct}%` }} className="bg-emerald-500 transition-all duration-500" title={`Available: ${stats.available}`} />
                  <div style={{ width: `${stats.outPct}%` }} className="bg-amber-500 transition-all duration-500" title={`Checked Out: ${stats.checkedOut}`} />
                  <div style={{ width: `${stats.repairPct}%` }} className="bg-red-500 transition-all duration-500" title={`Maintenance: ${stats.repair}`} />
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-[var(--text-muted)] tabular-nums">
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> {stats.available} Ready</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> {stats.checkedOut} Out</span>
                  <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> {stats.repair} Repair</span>
                  <span className="inline-flex items-center gap-1 pl-2 border-l border-[var(--glass-border)] text-[var(--primary)] font-semibold">
                    <Camera className="w-3 h-3" /> {stats.originalPhotos}/{stats.total} Original Photos
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Segmented Navigation Bar */}
          <div className="flex items-center justify-between gap-4 overflow-x-auto pb-1">
            <div className="inline-flex p-1 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] gap-1">
              {[
                { key: 'inventory', label: 'Catalog', count: assets.length },
                { key: 'checkouts', label: 'Active Checkouts', count: checkouts.length, alertCount: overdueCount },
                { key: 'maintenance', label: 'Maintenance', count: activeRepairs.length },
                { key: 'activity', label: 'Audit Register', count: activityLogs.length },
              ].map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                      active
                        ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
                        active
                          ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                          : 'bg-[var(--bg-hover)] text-[var(--text-muted)]'
                      }`}
                    >
                      {tab.count}
                    </span>
                    {tab.alertCount > 0 && (
                      <span className="w-2 h-2 rounded-full bg-red-500" title={`${tab.alertCount} overdue`} />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {loading ? (
            <div className="glass-panel rounded-2xl flex flex-col items-center justify-center p-16 gap-3">
              <div className="spinner" />
              <p className="text-xs font-medium text-[var(--text-muted)]">Loading studio asset inventory...</p>
            </div>
          ) : activeTab === 'inventory' ? (
            /* Inventory Catalog Tab */
            <div className="space-y-4">
              {/* Filter Toolbar */}
              <div className="glass-panel p-3 sm:p-4 rounded-2xl flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 flex-1">
                  {/* Search */}
                  <div className="relative flex-1 max-w-md">
                    <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                    <input
                      type="text"
                      placeholder="Search name, serial, model, location..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2 pl-9 pr-8 text-xs text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)] transition-colors"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery('')}
                        aria-label="Clear search"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-0.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  {/* Category Segmented Pills */}
                  <div className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] gap-1">
                    {[
                      { value: 'all', label: 'All' },
                      { value: 'PHOTOGRAPHY_VIDEO', label: 'Photo & Video' },
                      { value: 'MISCELLANEOUS', label: 'Misc' },
                    ].map((cat) => (
                      <button
                        key={cat.value}
                        type="button"
                        onClick={() => setCategoryFilter(cat.value)}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                          categoryFilter === cat.value
                            ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>

                  {/* Status Dropdown */}
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    aria-label="Filter by status"
                    className="bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2 px-3 text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)]"
                  >
                    <option value="all">All Statuses</option>
                    <option value="AVAILABLE">Available</option>
                    <option value="CHECKED_OUT">Checked Out</option>
                    <option value="UNDER_MAINTENANCE">Under Maintenance</option>
                    <option value="RETIRED">Retired</option>
                  </select>

                  {/* Image Source Filter */}
                  <select
                    value={imageFilter}
                    onChange={(e) => setImageFilter(e.target.value)}
                    aria-label="Filter by image type"
                    className="bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2 px-3 text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)]"
                  >
                    <option value="all">All Photos</option>
                    <option value="original">Original Photos Only</option>
                    <option value="stock">Needs Original Photo</option>
                  </select>
                </div>

                {/* Clear + View Toggle */}
                <div className="flex items-center justify-between sm:justify-end gap-2">
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold text-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>Reset</span>
                    </button>
                  )}

                  <span className="text-[11px] text-[var(--text-muted)] font-medium tabular-nums mr-1">
                    {filteredAssets.length} {filteredAssets.length === 1 ? 'item' : 'items'}
                  </span>

                  <div className="inline-flex p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)]">
                    <button
                      type="button"
                      onClick={() => setViewMode('grid')}
                      aria-label="Grid view"
                      title="Grid View"
                      className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                        viewMode === 'grid'
                          ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <LayoutGrid className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode('table')}
                      aria-label="Table view"
                      title="Table View"
                      className={`p-1.5 rounded-lg transition-all cursor-pointer ${
                        viewMode === 'table'
                          ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <List className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {filteredAssets.length === 0 ? (
                <div className="glass-panel rounded-2xl p-12 text-center space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] flex items-center justify-center mx-auto text-[var(--text-muted)]">
                    <Box className="w-6 h-6" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-[var(--text-primary)]">No assets match your filters</h4>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      Try clearing filters or add a new item to the equipment catalog.
                    </p>
                  </div>
                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearFilters}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--primary-soft)] text-[var(--primary)] text-xs font-semibold cursor-pointer"
                    >
                      Reset Filters
                    </button>
                  )}
                </div>
              ) : viewMode === 'grid' ? (
                /* Apple Grid View */
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                  {filteredAssets.map((asset) => {
                    const statusMeta = ASSET_STATUS_META[asset.status] || ASSET_STATUS_META.RETIRED;
                    const activeHolder = asset.checkouts?.find((c) => c.status === 'ACTIVE' || !c.returnedAt);
                    return (
                      <div
                        key={asset.id}
                        className="glass-panel glass-panel-hover rounded-2xl overflow-hidden flex flex-col justify-between group"
                      >
                        <div>
                          {/* Media Header */}
                          <div className="relative h-36 bg-[var(--bg-subtle)] overflow-hidden">
                            <img
                              src={asset.imageUrl || getAssetImageUrl(asset.name)}
                              alt={asset.name}
                              onClick={() => setPreviewAsset(asset)}
                              className="w-full h-full object-cover opacity-90 group-hover:scale-105 transition-transform duration-500 cursor-zoom-in"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/15 pointer-events-none" />

                            <span className="absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-semibold bg-black/55 backdrop-blur-md text-white keep-white border border-white/15">
                              {ASSET_CATEGORY_LABELS[asset.category] || 'Miscellaneous'}
                            </span>

                            <div className="absolute top-3 right-3 flex items-center gap-1.5">
                              <span className={`px-2 py-1 rounded-lg text-[9px] font-bold backdrop-blur-md border keep-white ${hasOriginalImage(asset) ? 'bg-sky-600/85 text-white border-sky-300/30' : 'bg-black/55 text-white/80 border-white/15'}`}>
                                {hasOriginalImage(asset) ? 'Original' : 'Stock'}
                              </span>
                              <span className={`px-2.5 py-1 rounded-lg text-[10px] font-bold shadow-sm ${statusMeta.solidBadgeClass}`}>
                                {statusMeta.label}
                              </span>
                            </div>

                            <div className="absolute bottom-3 left-3 right-3 flex items-end justify-between gap-2">
                              <h3 className="text-sm font-bold text-white keep-white line-clamp-1 drop-shadow">
                                {asset.name}
                              </h3>
                            </div>
                          </div>

                          {/* Body */}
                          <div className="p-4 space-y-3">
                            <div className="grid grid-cols-2 gap-3 text-xs">
                              <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)]">
                                <span className="text-[10px] text-[var(--text-muted)] flex items-center gap-1 font-medium">
                                  <Hash className="w-3 h-3" /> Model / S/N
                                </span>
                                <p className="font-mono font-semibold text-[var(--text-primary)] truncate mt-0.5 text-[11px]">
                                  {asset.modelNumber || 'N/A'}
                                </p>
                                <p className="font-mono text-[10px] text-[var(--text-muted)] truncate">
                                  {asset.serialNumber || 'No S/N'}
                                </p>
                              </div>
                              <div className="p-2.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)]">
                                <span className="text-[10px] text-[var(--text-muted)] flex items-center gap-1 font-medium">
                                  <MapPin className="w-3 h-3" /> Location
                                </span>
                                <p className="font-semibold text-[var(--text-primary)] truncate mt-0.5 text-[11px]">
                                  {asset.location || 'Studio'}
                                </p>
                                <p className="text-[10px] text-[var(--text-muted)] truncate">
                                  {activeHolder ? `Holder: ${activeHolder.user?.name}` : 'In Storage'}
                                </p>
                              </div>
                            </div>

                            {asset.notes && (
                              <p className="text-[11px] text-[var(--text-secondary)] line-clamp-2 leading-relaxed">
                                {asset.notes}
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Card Footer Actions */}
                        <div className="px-4 py-3 border-t border-[var(--glass-border)] bg-[var(--bg-subtle)] flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            {asset.status === 'AVAILABLE' && (
                              <button
                                type="button"
                                onClick={() => handleOpenCheckout(asset)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--primary-soft)] text-[var(--primary)] hover:opacity-90 text-[11px] font-semibold transition-all cursor-pointer"
                              >
                                <UserCheck className="w-3.5 h-3.5" />
                                <span>Assign</span>
                              </button>
                            )}
                            {asset.status !== 'UNDER_MAINTENANCE' && asset.status !== 'RETIRED' && (
                              <button
                                type="button"
                                onClick={() => handleOpenMaintenance(asset)}
                                title="Send to Maintenance"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-500/12 text-amber-500 hover:bg-amber-500/20 text-[11px] font-semibold transition-all cursor-pointer"
                              >
                                <Wrench className="w-3.5 h-3.5" />
                                <span>Repair</span>
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleOpenQuickPhoto(asset)}
                              title="Original Photo Options"
                              className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                hasOriginalImage(asset)
                                  ? 'text-sky-500 hover:bg-sky-500/12'
                                  : 'text-[var(--text-secondary)] hover:text-[var(--primary)] hover:bg-[var(--primary-soft)]'
                              }`}
                            >
                              <Camera className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenHistory(asset)}
                              title="Lifecycle Timeline"
                              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                            >
                              <History className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEditAsset(asset)}
                              title="Edit Asset"
                              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--primary)] hover:bg-[var(--primary-soft)] transition-colors cursor-pointer"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteAsset(asset.id, asset.name)}
                              title="Delete Asset"
                              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--danger)] hover:bg-red-500/12 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Dense Apple Ledger Table View */
                <div className="glass-panel rounded-2xl overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-[var(--glass-border)] bg-[var(--bg-subtle)]">
                          <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Asset Info</th>
                          <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Model / Serial</th>
                          <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Category</th>
                          <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Location</th>
                          <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Status</th>
                          <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--glass-border)]">
                        {filteredAssets.map((asset) => {
                          const statusMeta = ASSET_STATUS_META[asset.status] || ASSET_STATUS_META.RETIRED;
                          return (
                            <tr key={asset.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewAsset(asset)}
                                    className="w-10 h-10 rounded-xl overflow-hidden bg-[var(--bg-subtle)] border border-[var(--glass-border)] flex-shrink-0 cursor-zoom-in"
                                  >
                                    <img
                                      src={asset.imageUrl || getAssetImageUrl(asset.name)}
                                      alt={asset.name}
                                      className="w-full h-full object-cover"
                                    />
                                  </button>
                                  <div className="min-w-0">
                                    <span className="font-bold text-[var(--text-primary)] block truncate">{asset.name}</span>
                                    {asset.notes && (
                                      <span className="block text-[11px] text-[var(--text-muted)] line-clamp-1 mt-0.5">
                                        {asset.notes}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="p-4 font-mono">
                                <div className="text-[var(--text-primary)] font-medium">{asset.modelNumber || 'N/A'}</div>
                                <div className="text-[10px] text-[var(--text-muted)]">S/N: {asset.serialNumber || 'N/A'}</div>
                              </td>
                              <td className="p-4 text-[var(--text-secondary)] font-medium">
                                {ASSET_CATEGORY_LABELS[asset.category] || 'Miscellaneous'}
                              </td>
                              <td className="p-4 text-[var(--text-secondary)] font-medium">
                                {asset.location || 'Studio'}
                              </td>
                              <td className="p-4">
                                <span className={`inline-flex items-center gap-1.5 text-[10px] font-bold py-1 px-2.5 rounded-full ${statusMeta.badgeClass}`}>
                                  <span className={`w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`} />
                                  {statusMeta.label}
                                </span>
                              </td>
                              <td className="p-4 text-right">
                                <div className="flex items-center justify-end gap-1.5">
                                  {asset.status === 'AVAILABLE' && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenCheckout(asset)}
                                      title="Assign Checkout"
                                      className="p-1.5 rounded-lg bg-[var(--primary-soft)] text-[var(--primary)] hover:opacity-90 transition-all cursor-pointer"
                                    >
                                      <UserCheck className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  {asset.status !== 'UNDER_MAINTENANCE' && asset.status !== 'RETIRED' && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenMaintenance(asset)}
                                      title="Log Maintenance"
                                      className="p-1.5 rounded-lg bg-amber-500/12 text-amber-500 hover:bg-amber-500/20 transition-all cursor-pointer"
                                    >
                                      <Wrench className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleOpenQuickPhoto(asset)}
                                    title="Original Photo Options"
                                    className="p-1.5 rounded-lg bg-sky-500/12 text-sky-500 hover:bg-sky-500/20 transition-all cursor-pointer"
                                  >
                                    <Camera className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenHistory(asset)}
                                    title="Lifecycle History"
                                    className="p-1.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all cursor-pointer"
                                  >
                                    <History className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEditAsset(asset)}
                                    title="Edit Spec"
                                    className="p-1.5 rounded-lg bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--primary)] transition-all cursor-pointer"
                                  >
                                    <Edit className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteAsset(asset.id, asset.name)}
                                    title="Delete Asset"
                                    className="p-1.5 rounded-lg bg-red-500/10 text-[var(--danger)] hover:bg-red-500/20 transition-all cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'checkouts' ? (
            /* Active Checkouts Tab */
            <div className="glass-panel rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--glass-border)] bg-[var(--bg-subtle)]">
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Asset</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Assigned Employee</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Checkout Date</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Expected Return</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Notes</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--glass-border)]">
                    {checkouts.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center p-12 text-[var(--text-muted)]">
                          No active equipment checkouts right now.
                        </td>
                      </tr>
                    ) : (
                      checkouts.map((checkout) => {
                        const overdueDays = getOverdueDays(checkout.expectedReturnAt);
                        return (
                          <tr key={checkout.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                            <td className="p-4">
                              <span className="font-bold text-[var(--text-primary)] block">{checkout.asset.name}</span>
                              <span className="font-mono text-[10px] text-[var(--text-muted)]">
                                S/N: {checkout.asset.serialNumber || 'N/A'}
                              </span>
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-2.5">
                                <div className="h-7 w-7 bg-[var(--primary-soft)] rounded-full flex items-center justify-center text-[11px] font-bold text-[var(--primary)]">
                                  {checkout.user.name.charAt(0)}
                                </div>
                                <div>
                                  <span className="font-semibold text-[var(--text-primary)] block">{checkout.user.name}</span>
                                  <span className="text-[10px] text-[var(--text-muted)]">
                                    {checkout.user.department || 'Creative Team'}
                                  </span>
                                </div>
                              </div>
                            </td>
                            <td className="p-4 font-medium text-[var(--text-secondary)] tabular-nums">
                              {new Date(checkout.checkedOutAt).toLocaleDateString()}
                            </td>
                            <td className="p-4">
                              <div className="flex items-center gap-2 tabular-nums">
                                <span className={`font-semibold ${overdueDays > 0 ? 'text-[var(--danger)]' : 'text-[var(--text-secondary)]'}`}>
                                  {checkout.expectedReturnAt ? new Date(checkout.expectedReturnAt).toLocaleDateString() : 'Indefinite'}
                                </span>
                                {overdueDays > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-red-500/12 text-[var(--danger)] border border-red-500/25 text-[10px] font-bold">
                                    Overdue {overdueDays}d
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="p-4 text-[var(--text-muted)] italic max-w-[220px] truncate">
                              {checkout.checkoutNotes || '—'}
                            </td>
                            <td className="p-4 text-right">
                              <button
                                type="button"
                                onClick={() => handleForceReturn(checkout.id, checkout.asset.name)}
                                className="inline-flex items-center gap-1.5 bg-emerald-500/12 hover:bg-emerald-500/20 border border-emerald-500/25 text-[var(--success)] py-1.5 px-3 rounded-xl font-semibold text-[11px] transition-all cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Mark Returned</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : activeTab === 'maintenance' ? (
            /* Maintenance Tab */
            <div className="glass-panel rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-[var(--glass-border)] bg-[var(--bg-subtle)]">
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Asset</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Reported Issue</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Date Sent</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Estimated Cost</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Status</th>
                      <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--glass-border)]">
                    {activeRepairs.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="text-center p-12 text-[var(--text-muted)]">
                          All gear is healthy — zero open maintenance tickets.
                        </td>
                      </tr>
                    ) : (
                      activeRepairs.map((log) => (
                        <tr key={log.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                          <td className="p-4 font-bold text-[var(--text-primary)]">{log.asset.name}</td>
                          <td className="p-4 text-[var(--text-secondary)] font-medium max-w-[260px] truncate">{log.issue}</td>
                          <td className="p-4 text-[var(--text-muted)] tabular-nums">{new Date(log.sentAt).toLocaleDateString()}</td>
                          <td className="p-4 text-[var(--text-primary)] font-semibold tabular-nums">
                            {log.cost ? `$${Number(log.cost).toFixed(2)}` : 'Pending quote'}
                          </td>
                          <td className="p-4">
                            <span className="inline-flex items-center gap-1.5 text-[10px] font-bold py-1 px-2.5 bg-red-500/12 border border-red-500/25 text-[var(--danger)] rounded-full">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                              Repairing
                            </span>
                          </td>
                          <td className="p-4 text-right">
                            <button
                              type="button"
                              onClick={() => handleOpenResolve(log)}
                              className="inline-flex items-center gap-1.5 bg-emerald-500/12 hover:bg-emerald-500/20 border border-emerald-500/25 text-[var(--success)] py-1.5 px-3 rounded-xl font-semibold text-[11px] transition-all cursor-pointer"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Resolve & Restore</span>
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* Audit Register Tab */
            <div className="space-y-4">
              <div className="glass-panel p-4 sm:p-5 rounded-2xl flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap gap-6 sm:gap-10 text-xs">
                  <div>
                    <span className="text-[10px] text-[var(--text-muted)] block uppercase tracking-wider font-semibold">Total Transactions</span>
                    <span className="text-base font-bold text-[var(--text-primary)] tabular-nums">{activityLogs.length}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--text-muted)] block uppercase tracking-wider font-semibold">Active Out</span>
                    <span className="text-base font-bold text-amber-500 tabular-nums">
                      {activityLogs.filter((a) => a.status === 'ACTIVE').length}
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-[var(--text-muted)] block uppercase tracking-wider font-semibold">Return Rate</span>
                    <span className="text-base font-bold text-emerald-500 tabular-nums">
                      {activityLogs.length > 0
                        ? `${Math.round((activityLogs.filter((a) => a.status === 'RETURNED').length / activityLogs.length) * 100)}%`
                        : '0%'}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleExportActivityCSV}
                  disabled={activityLogs.length === 0}
                  className="bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white keep-white text-xs font-semibold py-2 px-4 rounded-xl flex items-center gap-1.5 cursor-pointer shadow-[var(--shadow-sm)] transition-all active:scale-[0.98]"
                >
                  <Download className="w-4 h-4" />
                  <span>Export Audit CSV</span>
                </button>
              </div>

              <div className="glass-panel rounded-2xl overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[var(--glass-border)] bg-[var(--bg-subtle)]">
                        <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Asset</th>
                        <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Employee</th>
                        <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Checkout</th>
                        <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Returned</th>
                        <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Status</th>
                        <th className="p-4 text-[10px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Condition Feedback</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--glass-border)]">
                      {activityLogs.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="text-center p-12 text-[var(--text-muted)]">No audit register activity logged.</td>
                        </tr>
                      ) : (
                        activityLogs.map((log) => (
                          <tr key={log.id} className="hover:bg-[var(--bg-subtle)] transition-colors">
                            <td className="p-4 font-bold text-[var(--text-primary)]">{log.asset.name}</td>
                            <td className="p-4 text-[var(--text-secondary)] font-medium">{log.user.name}</td>
                            <td className="p-4 text-[var(--text-secondary)] tabular-nums">
                              <div>{new Date(log.checkedOutAt).toLocaleDateString()}</div>
                              <span className="text-[10px] text-[var(--text-muted)]">{log.checkoutNotes || 'No notes'}</span>
                            </td>
                            <td className="p-4 text-[var(--text-secondary)] tabular-nums">
                              {log.returnedAt ? (
                                <div>
                                  <div>{new Date(log.returnedAt).toLocaleDateString()}</div>
                                  <span className="text-[10px] text-[var(--text-muted)]">{log.returnNotes || 'No notes'}</span>
                                </div>
                              ) : (
                                <span className="text-[10px] text-[var(--text-muted)] italic">Not returned yet</span>
                              )}
                            </td>
                            <td className="p-4">
                              <span
                                className={`inline-flex items-center gap-1.5 text-[10px] font-bold py-1 px-2.5 rounded-full ${
                                  log.status === 'ACTIVE'
                                    ? 'bg-amber-500/12 text-amber-500 border border-amber-500/25'
                                    : 'bg-emerald-500/12 text-emerald-500 border border-emerald-500/25'
                                }`}
                              >
                                {log.status === 'ACTIVE' ? 'Out' : 'Returned'}
                              </span>
                            </td>
                            <td className="p-4 text-[var(--text-muted)] italic max-w-[180px] truncate">
                              {log.returnNotes || '—'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Asset Add/Edit Modal */}
      {showAssetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[520px] max-h-[90vh] overflow-y-auto p-6 rounded-3xl glass-panel animate-slide-up relative">
            <button
              type="button"
              onClick={() => setShowAssetModal(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-xl hover:bg-[var(--bg-hover)] transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mb-5">
              <span className="text-[10px] uppercase font-bold text-[var(--primary)] tracking-wider">
                Asset Manager
              </span>
              <h3 className="text-base font-bold text-[var(--text-primary)] mt-1">
                {isEditingAsset ? 'Edit Asset Specification' : 'Catalog New Asset'}
              </h3>
            </div>

            <form onSubmit={handleSaveAsset} className="space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Asset Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sony FX3 Cinema Camera"
                  value={assetName}
                  onChange={(e) => setAssetName(e.target.value)}
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2.5 px-3.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                    Category
                  </label>
                  <select
                    value={assetCategory}
                    onChange={(e) => setAssetCategory(e.target.value)}
                    className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2.5 px-3 text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)]"
                  >
                    <option value="PHOTOGRAPHY_VIDEO">Photo & Video</option>
                    <option value="MISCELLANEOUS">Miscellaneous</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                    Serial Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. SN-89230489"
                    value={assetSerial}
                    onChange={(e) => setAssetSerial(e.target.value)}
                    className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2.5 px-3.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                    Model Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. ILME-FX3"
                    value={assetModel}
                    onChange={(e) => setAssetModel(e.target.value)}
                    className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2.5 px-3.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                    Storage Location
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Cabinet B3"
                    value={assetLocation}
                    onChange={(e) => setAssetLocation(e.target.value)}
                    className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2.5 px-3.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>
              </div>

              {/* Original Image Options Picker */}
              <div className="p-4 rounded-2xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-[11px] font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Camera className="w-3.5 h-3.5 text-[var(--primary)]" />
                    <span>Original Image Options</span>
                  </label>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${assetImageUrl ? 'bg-sky-500/12 text-sky-500' : 'bg-[var(--bg-hover)] text-[var(--text-muted)]'}`}>
                    {assetImageUrl ? 'Custom / Original Set' : 'Auto Category Fallback'}
                  </span>
                </div>

                {/* Source Option Pills */}
                <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)]">
                  {[
                    { id: 'upload', label: 'Upload / Camera', icon: Upload },
                    { id: 'url', label: 'Image URL', icon: Link2 },
                    { id: 'preset', label: 'Studio Presets', icon: ImageIcon },
                  ].map((opt) => {
                    const Icon = opt.icon;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setImageSourceMode(opt.id)}
                        className={`flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                          imageSourceMode === opt.id
                            ? 'bg-[var(--primary-soft)] text-[var(--primary)]'
                            : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-[var(--bg-card)] border border-[var(--glass-border)] flex-shrink-0">
                    <img
                      src={assetImageUrl || getAssetImageUrl(assetName)}
                      alt="Asset preview"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-2">
                    {imageSourceMode === 'upload' && (
                      <div className="flex flex-wrap gap-2">
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)] hover:border-[var(--primary)] text-[var(--text-primary)] font-semibold cursor-pointer">
                          {uploadingPhoto ? <div className="spinner !w-3.5 !h-3.5" /> : <Upload className="w-3.5 h-3.5 text-[var(--primary)]" />}
                          <span>{uploadingPhoto ? 'Uploading...' : 'Choose Photo'}</span>
                          <input type="file" accept="image/*" onChange={handleAssetImageUpload} className="hidden" />
                        </label>
                        <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--glass-border)] hover:border-[var(--primary)] text-[var(--text-primary)] font-semibold cursor-pointer">
                          <Camera className="w-3.5 h-3.5 text-emerald-500" />
                          <span>Camera Snap</span>
                          <input type="file" accept="image/*" capture="environment" onChange={handleAssetImageUpload} className="hidden" />
                        </label>
                      </div>
                    )}

                    {imageSourceMode === 'url' && (
                      <input
                        type="url"
                        placeholder="https://... paste original photo link"
                        value={assetImageUrl}
                        onChange={(e) => setAssetImageUrl(e.target.value)}
                        className="w-full bg-[var(--bg-card)] border border-[var(--glass-border)] rounded-xl py-2 px-3 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)]"
                      />
                    )}

                    {imageSourceMode === 'preset' && (
                      <div className="grid grid-cols-4 gap-1.5">
                        {ASSET_STOCK_PRESETS.map((preset) => (
                          <button
                            key={preset.key}
                            type="button"
                            onClick={() => setAssetImageUrl(preset.url)}
                            title={preset.label}
                            className={`relative h-10 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                              assetImageUrl === preset.url
                                ? 'border-[var(--primary)] ring-2 ring-[var(--primary-soft)]'
                                : 'border-[var(--glass-border)] opacity-80 hover:opacity-100'
                            }`}
                          >
                            <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}

                    {assetImageUrl && (
                      <button
                        type="button"
                        onClick={() => setAssetImageUrl('')}
                        className="text-[11px] font-semibold text-[var(--text-muted)] hover:text-[var(--danger)] transition-colors cursor-pointer"
                      >
                        Clear custom image (use auto category match)
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Specifications / Notes
                </label>
                <textarea
                  placeholder="Included accessories, condition notes, firmware version..."
                  rows={3}
                  value={assetNotes}
                  onChange={(e) => setAssetNotes(e.target.value)}
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl p-3 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)] resize-none"
                />
              </div>

              <div className="flex gap-3 pt-4 border-t border-[var(--glass-border)]">
                <button
                  type="button"
                  onClick={() => setShowAssetModal(false)}
                  className="flex-1 bg-[var(--bg-subtle)] border border-[var(--glass-border)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] font-semibold py-2.5 rounded-xl cursor-pointer transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAsset || uploadingPhoto}
                  className="flex-1 bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white keep-white font-semibold py-2.5 rounded-xl hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer shadow-[var(--shadow-sm)] disabled:opacity-60"
                >
                  {savingAsset ? 'Saving...' : isEditingAsset ? 'Update Asset' : 'Save Asset'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Manual Checkout Modal */}
      {showCheckoutModal && selectedAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[450px] p-6 rounded-3xl glass-panel animate-slide-up relative">
            <button
              type="button"
              onClick={() => setShowCheckoutModal(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-xl hover:bg-[var(--bg-hover)] transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mb-4">
              <span className="text-[10px] uppercase font-bold text-[var(--primary)] tracking-wider">
                Asset Allocation
              </span>
              <h3 className="text-base font-bold text-[var(--text-primary)] mt-1">Assign Equipment Checkout</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Assign <strong className="text-[var(--text-primary)]">{selectedAsset.name}</strong> directly to an employee.
              </p>
            </div>

            <form onSubmit={handleCheckout} className="space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Select Employee
                </label>
                <select
                  value={checkoutUserId}
                  onChange={(e) => setCheckoutUserId(e.target.value)}
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2.5 px-3 text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)]"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.name} ({emp.employeeId || 'No ID'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Expected Return Date
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
                  <input
                    type="date"
                    required
                    value={expectedReturnDate}
                    onChange={(e) => setExpectedReturnDate(e.target.value)}
                    className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2.5 pl-10 pr-4 text-[var(--text-primary)] focus:outline-none focus:border-[var(--primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Assignment Notes
                </label>
                <textarea
                  placeholder="Shoot name, client project, or purpose..."
                  rows={2}
                  value={checkoutNotes}
                  onChange={(e) => setCheckoutNotes(e.target.value)}
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl p-3 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)] resize-none"
                />
              </div>

              <div className="flex gap-3 pt-3 border-t border-[var(--glass-border)]">
                <button
                  type="button"
                  onClick={() => setShowCheckoutModal(false)}
                  className="flex-1 bg-[var(--bg-subtle)] border border-[var(--glass-border)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] font-semibold py-2.5 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white keep-white font-semibold py-2.5 rounded-xl hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer shadow-[var(--shadow-sm)]"
                >
                  Confirm Assignment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Send to Maintenance Modal */}
      {showMaintenanceModal && maintenanceAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[450px] p-6 rounded-3xl glass-panel animate-slide-up relative">
            <button
              type="button"
              onClick={() => setShowMaintenanceModal(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-xl hover:bg-[var(--bg-hover)] transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mb-4">
              <span className="text-[10px] uppercase font-bold text-amber-500 tracking-wider">
                Maintenance Portal
              </span>
              <h3 className="text-base font-bold text-[var(--text-primary)] mt-1">Log Equipment Repair</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Move <strong className="text-[var(--text-primary)]">{maintenanceAsset.name}</strong> into maintenance.
              </p>
            </div>

            <form onSubmit={handleMaintenance} className="space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Reported Issue *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Scratched lens element, loose mount ring"
                  value={maintenanceIssue}
                  onChange={(e) => setMaintenanceIssue(e.target.value)}
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2.5 px-3.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Estimated Repair Cost ($)
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="e.g. 150.00 (optional)"
                  value={maintenanceCost}
                  onChange={(e) => setMaintenanceCost(e.target.value)}
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2.5 px-3.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Additional Notes
                </label>
                <textarea
                  placeholder="Service center, ticket number, technician contact..."
                  rows={3}
                  value={maintenanceNotes}
                  onChange={(e) => setMaintenanceNotes(e.target.value)}
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl p-3 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)] resize-none"
                />
              </div>

              <div className="flex gap-3 pt-3 border-t border-[var(--glass-border)]">
                <button
                  type="button"
                  onClick={() => setShowMaintenanceModal(false)}
                  className="flex-1 bg-[var(--bg-subtle)] border border-[var(--glass-border)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] font-semibold py-2.5 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-red-600 hover:bg-red-500 text-white keep-white font-semibold py-2.5 rounded-xl transition-all cursor-pointer shadow-[var(--shadow-sm)]"
                >
                  Send to Maintenance
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Resolve Maintenance Modal */}
      {showResolveModal && resolveLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[450px] p-6 rounded-3xl glass-panel animate-slide-up relative">
            <button
              type="button"
              onClick={() => setShowResolveModal(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-xl hover:bg-[var(--bg-hover)] transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mb-4">
              <span className="text-[10px] uppercase font-bold text-emerald-500 tracking-wider">
                Maintenance Resolution
              </span>
              <h3 className="text-base font-bold text-[var(--text-primary)] mt-1">Complete Repair Ticket</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Resolve issue for <strong className="text-[var(--text-primary)]">{resolveLog.asset.name}</strong>
              </p>
            </div>

            <form onSubmit={handleResolve} className="space-y-4 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Final Repair Cost ($) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  required
                  placeholder="e.g. 120.00"
                  value={resolveCost}
                  onChange={(e) => setResolveCost(e.target.value)}
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2.5 px-3.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1.5">
                  Resolution Notes *
                </label>
                <textarea
                  placeholder="e.g. Replaced cable, cleaned sensor, calibration verified."
                  required
                  rows={3}
                  value={resolveNotes}
                  onChange={(e) => setResolveNotes(e.target.value)}
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl p-3 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)] resize-none"
                />
              </div>

              <label className="flex items-center gap-2.5 p-3 rounded-xl bg-red-500/8 border border-red-500/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={retireAsset}
                  onChange={(e) => setRetireAsset(e.target.checked)}
                  className="rounded text-red-500 focus:ring-red-500"
                />
                <span className="text-[11px] font-semibold text-[var(--danger)]">
                  Retire Asset Permanently (Decommission Item)
                </span>
              </label>

              <div className="flex gap-3 pt-3 border-t border-[var(--glass-border)]">
                <button
                  type="button"
                  onClick={() => setShowResolveModal(false)}
                  className="flex-1 bg-[var(--bg-subtle)] border border-[var(--glass-border)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] font-semibold py-2.5 rounded-xl cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white keep-white font-semibold py-2.5 rounded-xl transition-all cursor-pointer shadow-[var(--shadow-sm)]"
                >
                  {retireAsset ? 'Retire Asset' : 'Complete & Restore'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Lifecycle History Timeline Modal */}
      {showHistoryModal && historyAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[600px] p-6 rounded-3xl glass-panel animate-slide-up relative">
            <button
              type="button"
              onClick={() => setShowHistoryModal(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-xl hover:bg-[var(--bg-hover)] transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mb-4 pb-3 border-b border-[var(--glass-border)]">
              <span className="text-[10px] uppercase font-bold text-[var(--primary)] tracking-wider">
                Asset Lifecycle
              </span>
              <h3 className="text-base font-bold text-[var(--text-primary)] mt-1">{historyAsset.name}</h3>
              <p className="text-[11px] text-[var(--text-muted)] mt-0.5 font-mono">
                Model: {historyAsset.modelNumber || 'N/A'} · S/N: {historyAsset.serialNumber || 'N/A'}
              </p>
            </div>

            {historyLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="spinner" />
              </div>
            ) : assetHistoryLogs.length === 0 ? (
              <div className="text-center py-12 text-xs text-[var(--text-muted)]">
                No checkout or repair events recorded for this asset yet.
              </div>
            ) : (
              <div className="max-h-[380px] overflow-y-auto pr-2">
                <div className="relative border-l border-[var(--glass-border)] ml-3 pl-6 space-y-5 text-xs">
                  {assetHistoryLogs.map((log, index) => (
                    <div key={index} className="relative">
                      <span
                        className={`absolute -left-[31px] top-0.5 h-4 w-4 rounded-full border-2 bg-[var(--bg-card)] flex items-center justify-center ${
                          log.type === 'CHECKOUT'
                            ? 'border-amber-500 text-amber-500'
                            : log.type === 'RETURN'
                            ? 'border-emerald-500 text-emerald-500'
                            : log.type === 'REPAIR_START'
                            ? 'border-red-500 text-red-500'
                            : 'border-[var(--primary)] text-[var(--primary)]'
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                      </span>

                      <div>
                        <div className="flex items-center justify-between text-[10px] text-[var(--text-muted)]">
                          <span className="tabular-nums">{log.timestamp.toLocaleString()}</span>
                          <span
                            className={`font-bold uppercase tracking-wider text-[9px] ${
                              log.type === 'CHECKOUT'
                                ? 'text-amber-500'
                                : log.type === 'RETURN'
                                ? 'text-emerald-500'
                                : log.type === 'REPAIR_START'
                                ? 'text-[var(--danger)]'
                                : 'text-[var(--primary)]'
                            }`}
                          >
                            {log.type.replace('_', ' ')}
                          </span>
                        </div>

                        <div className="mt-1 text-xs text-[var(--text-primary)]">
                          {log.type === 'CHECKOUT' && (
                            <p>
                              Checked out to <strong className="text-[var(--primary)]">{log.user}</strong>
                            </p>
                          )}
                          {log.type === 'RETURN' && (
                            <p>
                              Checked back in by <strong className="text-[var(--success)]">{log.user}</strong>
                            </p>
                          )}
                          {log.type === 'REPAIR_START' && (
                            <p>
                              Sent to maintenance: <strong className="text-[var(--danger)]">{log.issue}</strong>
                            </p>
                          )}
                          {log.type === 'REPAIR_RESOLVE' && (
                            <p>
                              Repair completed: <strong className="text-[var(--success)]">Resolved</strong>
                            </p>
                          )}
                        </div>

                        {log.notes && (
                          <p className="mt-1.5 text-[11px] text-[var(--text-secondary)] bg-[var(--bg-subtle)] p-2.5 rounded-xl border border-[var(--glass-border)] italic">
                            &ldquo;{log.notes}&rdquo;
                          </p>
                        )}

                        {log.cost !== undefined && log.cost !== null && (
                          <p className="mt-1 text-[10px] text-[var(--text-muted)] tabular-nums">
                            Cost: <strong className="text-[var(--text-primary)]">${parseFloat(log.cost).toFixed(2)}</strong>
                          </p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-6 pt-3 border-t border-[var(--glass-border)] flex justify-end">
              <button
                type="button"
                onClick={() => setShowHistoryModal(false)}
                className="bg-[var(--bg-subtle)] border border-[var(--glass-border)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] font-semibold py-2 px-5 rounded-xl cursor-pointer text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quick Original Image Options Modal */}
      {showPhotoModal && photoModalAsset && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4" role="dialog" aria-modal="true">
          <div className="w-full max-w-[480px] p-6 rounded-3xl glass-panel animate-slide-up relative">
            <button
              type="button"
              onClick={() => setShowPhotoModal(false)}
              aria-label="Close modal"
              className="absolute right-4 top-4 text-[var(--text-muted)] hover:text-[var(--text-primary)] p-1.5 rounded-xl hover:bg-[var(--bg-hover)] transition-all cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="mb-4">
              <span className="text-[10px] uppercase font-bold text-[var(--primary)] tracking-wider">
                Original Image Manager
              </span>
              <h3 className="text-base font-bold text-[var(--text-primary)] mt-1">{photoModalAsset.name}</h3>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Attach a real studio photo, snap from camera, paste a URL, or select a preset.
              </p>
            </div>

            <form onSubmit={handleSaveQuickPhoto} className="space-y-4 text-xs">
              <div className="relative h-44 rounded-2xl overflow-hidden bg-[var(--bg-subtle)] border border-[var(--glass-border)]">
                <img
                  src={photoModalUrl || getAssetImageUrl(photoModalAsset.name)}
                  alt={photoModalAsset.name}
                  className="w-full h-full object-cover"
                />
                <span className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-bold backdrop-blur-md keep-white ${photoModalUrl ? 'bg-sky-600/90 text-white' : 'bg-black/60 text-white'}`}>
                  {photoModalUrl ? 'Original / Custom Image' : 'Auto Category Stock'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)]">
                {[
                  { id: 'upload', label: 'Upload / Snap', icon: Upload },
                  { id: 'url', label: 'Paste URL', icon: Link2 },
                  { id: 'preset', label: 'Studio Presets', icon: ImageIcon },
                ].map((opt) => {
                  const Icon = opt.icon;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setImageSourceMode(opt.id)}
                      className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-[11px] font-semibold transition-all cursor-pointer ${
                        imageSourceMode === opt.id
                          ? 'bg-[var(--bg-card)] text-[var(--text-primary)] shadow-[var(--shadow-sm)]'
                          : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{opt.label}</span>
                    </button>
                  );
                })}
              </div>

              {imageSourceMode === 'upload' && (
                <div className="grid grid-cols-2 gap-3">
                  <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-2xl bg-[var(--bg-subtle)] border border-dashed border-[var(--glass-border-h)] hover:border-[var(--primary)] cursor-pointer transition-colors">
                    {uploadingPhoto ? <div className="spinner" /> : <Upload className="w-5 h-5 text-[var(--primary)]" />}
                    <span className="font-semibold text-[var(--text-primary)]">
                      {uploadingPhoto ? 'Uploading...' : 'Upload Photo'}
                    </span>
                    <input type="file" accept="image/*" onChange={handleQuickPhotoUpload} className="hidden" />
                  </label>
                  <label className="flex flex-col items-center justify-center gap-1.5 p-4 rounded-2xl bg-[var(--bg-subtle)] border border-dashed border-[var(--glass-border-h)] hover:border-emerald-500 cursor-pointer transition-colors">
                    <Camera className="w-5 h-5 text-emerald-500" />
                    <span className="font-semibold text-[var(--text-primary)]">Take Photo</span>
                    <input type="file" accept="image/*" capture="environment" onChange={handleQuickPhotoUpload} className="hidden" />
                  </label>
                </div>
              )}

              {imageSourceMode === 'url' && (
                <input
                  type="url"
                  placeholder="https://... paste original gear image URL"
                  value={photoModalUrl}
                  onChange={(e) => setPhotoModalUrl(e.target.value)}
                  className="w-full bg-[var(--bg-subtle)] border border-[var(--glass-border)] rounded-xl py-2.5 px-3.5 text-[var(--text-primary)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--primary)]"
                />
              )}

              {imageSourceMode === 'preset' && (
                <div className="grid grid-cols-4 gap-2">
                  {ASSET_STOCK_PRESETS.map((preset) => (
                    <button
                      key={preset.key}
                      type="button"
                      onClick={() => setPhotoModalUrl(preset.url)}
                      className={`group relative h-14 rounded-xl overflow-hidden border transition-all cursor-pointer ${
                        photoModalUrl === preset.url
                          ? 'border-[var(--primary)] ring-2 ring-[var(--primary-soft)]'
                          : 'border-[var(--glass-border)]'
                      }`}
                    >
                      <img src={preset.url} alt={preset.label} className="w-full h-full object-cover" />
                      <span className="sr-only">{preset.label}</span>
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between gap-3 pt-3 border-t border-[var(--glass-border)]">
                {photoModalUrl ? (
                  <button
                    type="button"
                    onClick={() => setPhotoModalUrl('')}
                    className="text-[11px] font-semibold text-[var(--danger)] hover:underline cursor-pointer"
                  >
                    Remove Original Photo
                  </button>
                ) : <span />}

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowPhotoModal(false)}
                    className="px-4 py-2 rounded-xl bg-[var(--bg-subtle)] border border-[var(--glass-border)] text-[var(--text-primary)] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingPhotoModal || uploadingPhoto}
                    className="px-5 py-2 rounded-xl bg-gradient-to-r from-[var(--primary)] to-[var(--secondary)] text-white keep-white font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {savingPhotoModal ? 'Saving...' : 'Save Photo'}
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Image Lightbox Modal */}
      {previewAsset && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-md p-4 cursor-zoom-out animate-fade-in"
          onClick={() => setPreviewAsset(null)}
          role="dialog"
          aria-modal="true"
        >
          <button
            type="button"
            onClick={() => setPreviewAsset(null)}
            aria-label="Close image preview"
            className="absolute right-5 top-5 text-white keep-white p-2 rounded-full bg-white/15 hover:bg-white/25 transition-all cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="max-w-3xl w-full flex flex-col items-center gap-3" onClick={(e) => e.stopPropagation()}>
            <img
              src={previewAsset.imageUrl || getAssetImageUrl(previewAsset.name)}
              alt={previewAsset.name}
              className="max-w-full max-h-[75vh] object-contain rounded-2xl shadow-2xl border border-white/15"
            />
            <div className="text-center">
              <h3 className="text-sm font-bold text-white keep-white">{previewAsset.name}</h3>
              {previewAsset.modelNumber && (
                <p className="text-xs text-white/75 mt-0.5">{previewAsset.modelNumber}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
