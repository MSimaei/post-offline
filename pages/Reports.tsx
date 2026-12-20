
import React, { useState, useMemo } from 'react';
import { Parcel, ParcelStatus, Recipient, ParcelTypeItem } from '../types';
import { 
    Download, 
    Edit2, 
    Search, 
    X, 
    Save, 
    MapPin,
    AlertCircle,
    Calendar,
    ChevronUp,
    ChevronDown,
    ArrowUpDown,
    Tag,
    Clock,
    FileText,
    Truck
} from 'lucide-react';
import { STATUS_COLORS, PARCEL_STATUSES } from '../constants';
import { isValidJalaliDate, persianToEnglishDigits, getTodayJalali } from '../utils/date';

interface ReportsProps {
  parcels: Parcel[];
  recipients: Recipient[];
  parcelTypes: ParcelTypeItem[];
  onUpdateParcel: (parcel: Parcel) => void;
}

type SortKey = 'recipientName' | 'status' | 'sendDate' | 'deliveryDate' | 'type' | 'trackingNumber';
type SortOrder = 'asc' | 'desc';

const Reports: React.FC<ReportsProps> = ({ parcels, onUpdateParcel, recipients, parcelTypes }) => {
  const [filterSearch, setFilterSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [filterType, setFilterType] = useState<string>('ALL');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Parcel | null>(null);
  const [dateErrors, setDateErrors] = useState<{send?: boolean, delivery?: boolean}>({});
  
  // Sort state
  const [sortKey, setSortKey] = useState<SortKey>('sendDate');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
        setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
        setSortKey(key);
        setSortOrder('asc');
    }
  };

  const filteredData = useMemo(() => {
    let data = [...parcels].filter(p => {
      const matchSearch = (p.recipientName || '').includes(filterSearch) || 
                          (p.trackingNumber || '').includes(filterSearch) ||
                          (p.address || '').includes(filterSearch);
      const matchStatus = filterStatus === 'ALL' || p.status === filterStatus;
      const matchType = filterType === 'ALL' || p.type === filterType;
      return matchSearch && matchStatus && matchType;
    });

    data.sort((a, b) => {
        const valA = a[sortKey] || '';
        const valB = b[sortKey] || '';
        
        if (valA < valB) return sortOrder === 'asc' ? -1 : 1;
        if (valA > valB) return sortOrder === 'asc' ? 1 : -1;
        return 0;
    });

    return data;
  }, [parcels, filterSearch, filterStatus, filterType, sortKey, sortOrder]);

  const handleExport = () => {
    const headers = ["گیرنده", "آدرس مرسوله", "شماره پیگیری", "نوع", "وضعیت", "تاریخ ارسال", "تاریخ تغییر وضعیت", "توضیحات"];
    const rows = filteredData.map(p => [
      `"${p.recipientName}"`,
      `"${p.address.replace(/"/g, '""')}"`,
      `="${p.trackingNumber}"`,
      `"${p.type}"`,
      `"${p.status}"`,
      `"${p.sendDate}"`,
      `"${p.deliveryDate || ''}"`,
      `"${(p.description || '').replace(/"/g, '""')}"`
    ]);
    const csvContent = "sep=,\n" + headers.join(",") + "\n" + rows.map(e => e.join(",")).join("\n");
    const BOM = "\uFEFF";
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `گزارش_مرسولات_${getTodayJalali().replace(/\//g, '-')}.csv`);
    link.click();
    URL.revokeObjectURL(url);
  };

  const startEdit = (p: Parcel) => {
    setEditingId(p.id);
    setEditForm({ ...p });
    setDateErrors({});
  };

  const saveEdit = () => {
    if (editForm) {
      const errors: {send?: boolean, delivery?: boolean} = {};
      const cleanSendDate = persianToEnglishDigits(editForm.sendDate);
      
      if (!isValidJalaliDate(cleanSendDate)) errors.send = true;
      
      // اگر وضعیت "در جریان" نیست، باید تاریخ تحویل معتبر باشد یا از امروز استفاده شود
      if (editForm.status !== ParcelStatus.IN_PROGRESS) {
        const dDate = editForm.deliveryDate || getTodayJalali();
        const cleanDeliveryDate = persianToEnglishDigits(dDate);
        if (!isValidJalaliDate(cleanDeliveryDate)) errors.delivery = true;
      }

      if (Object.keys(errors).length > 0) {
        setDateErrors(errors);
        return;
      }

      onUpdateParcel({
        ...editForm,
        sendDate: cleanSendDate,
        deliveryDate: editForm.status === ParcelStatus.IN_PROGRESS ? undefined : (editForm.deliveryDate || getTodayJalali())
      });
      
      setEditingId(null);
      setEditForm(null);
    }
  };

  const SortIcon = ({ k }: { k: SortKey }) => {
    if (sortKey !== k) return <ArrowUpDown size={12} className="opacity-30" />;
    return sortOrder === 'asc' ? <ChevronUp size={14} className="text-brand-light" /> : <ChevronDown size={14} className="text-brand-light" />;
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20 text-right">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
            <h1 className="text-3xl font-black text-brand-dark">گزارشات و مدیریت مرکزی</h1>
            <p className="text-slate-500 mt-1 font-medium">مشاهده، فیلتر و ویرایش جامع تمامی مرسوله‌های ثبت شده</p>
        </div>
        <button 
            onClick={handleExport}
            className="flex items-center justify-center gap-2 px-6 py-3 bg-brand-light text-white font-black rounded-2xl hover:bg-brand-hover transition-all shadow-lg shadow-brand-light/20"
        >
            <Download size={20} />
            خروجی اکسل
        </button>
      </header>

      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
        <div className="space-y-2">
            <label className="text-xs font-black text-slate-400">جستجوی هوشمند</label>
            <div className="relative">
                <input 
                    type="text" 
                    value={filterSearch}
                    onChange={(e) => setFilterSearch(e.target.value)}
                    placeholder="نام، کد رهگیری یا نشانی..."
                    className="w-full p-3 pr-10 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-light outline-none text-sm font-bold"
                />
                <Search size={18} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" />
            </div>
        </div>

        <div className="space-y-2">
            <label className="text-xs font-black text-slate-400">فیلتر وضعیت</label>
            <select 
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl outline-none text-sm font-bold"
            >
                <option value="ALL">همه وضعیت‌ها</option>
                {PARCEL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>
        </div>

        <div className="space-y-2">
            <label className="text-xs font-black text-slate-400">نوع مرسوله</label>
            <select 
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-300 rounded-xl outline-none text-sm font-bold"
            >
                <option value="ALL">همه انواع</option>
                {parcelTypes.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
            </select>
        </div>

        <div className="bg-brand-dark/5 p-3 rounded-xl flex items-center justify-between text-brand-dark font-black border border-brand-dark/10">
            <span className="text-xs">یافته‌ها:</span>
            <span className="text-lg">{filteredData.length} مورد</span>
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto custom-scrollbar">
          <table className="w-full text-right border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="px-6 py-4 text-xs font-black text-slate-500 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => handleSort('recipientName')}>
                    <div className="flex items-center gap-2">
                        مرسوله و گیرنده
                        <SortIcon k="recipientName" />
                    </div>
                </th>
                <th className="px-6 py-4 text-xs font-black text-slate-500">نشانی</th>
                <th className="px-6 py-4 text-xs font-black text-slate-500 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => handleSort('status')}>
                    <div className="flex items-center gap-2">
                        وضعیت
                        <SortIcon k="status" />
                    </div>
                </th>
                <th className="px-6 py-4 text-xs font-black text-slate-500 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => handleSort('sendDate')}>
                    <div className="flex items-center gap-2">
                        تاریخ ارسال
                        <SortIcon k="sendDate" />
                    </div>
                </th>
                <th className="px-6 py-4 text-xs font-black text-slate-500 cursor-pointer hover:bg-slate-100 transition-colors" onClick={() => handleSort('deliveryDate')}>
                    <div className="flex items-center gap-2">
                        تاریخ وضعیت
                        <SortIcon k="deliveryDate" />
                    </div>
                </th>
                <th className="px-6 py-4 text-xs font-black text-slate-500">توضیحات</th>
                <th className="px-6 py-4 text-xs font-black text-slate-500 text-center">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredData.map(p => {
                const isEditing = editingId === p.id;
                return (
                  <tr key={p.id} className={`transition-all ${isEditing ? 'bg-brand-light/10' : 'hover:bg-slate-50/50'}`}>
                    {/* گیرنده و اطلاعات پایه */}
                    <td className="px-6 py-4">
                      {isEditing ? (
                        <div className="space-y-2 min-w-[150px]">
                          <input 
                            value={editForm?.recipientName} 
                            onChange={(e) => setEditForm(prev => prev?({...prev, recipientName: e.target.value}):null)} 
                            className="w-full p-2 text-xs border border-slate-300 rounded-lg focus:ring-1 focus:ring-brand-light outline-none font-bold" 
                            placeholder="نام گیرنده"
                          />
                          <div className="grid grid-cols-2 gap-2">
                             <input 
                                value={editForm?.trackingNumber} 
                                onChange={(e) => setEditForm(prev => prev?({...prev, trackingNumber: e.target.value}):null)} 
                                className="w-full p-2 text-[10px] border border-slate-300 rounded-lg outline-none font-mono" 
                                placeholder="کد رهگیری"
                             />
                             <select 
                                value={editForm?.type} 
                                onChange={(e) => setEditForm(prev => prev?({...prev, type: e.target.value}):null)} 
                                className="w-full p-2 text-[10px] border border-slate-300 rounded-lg outline-none"
                             >
                                {parcelTypes.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                             </select>
                          </div>
                        </div>
                      ) : (
                        <div className="min-w-[150px]">
                          <p className="font-bold text-slate-900 text-sm">{p.recipientName}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded font-bold">{p.type}</span>
                            <span className="text-[10px] text-slate-300 font-mono">#{p.trackingNumber}</span>
                          </div>
                        </div>
                      )}
                    </td>

                    {/* نشانی */}
                    <td className="px-6 py-4 max-w-[200px]">
                      {isEditing ? (
                        <textarea 
                            value={editForm?.address} 
                            onChange={(e) => setEditForm(prev => prev?({...prev, address: e.target.value}):null)} 
                            className="w-full p-2 text-[10px] border border-slate-300 rounded-lg focus:ring-1 focus:ring-brand-light outline-none font-medium h-16 resize-none shadow-inner"
                        />
                      ) : (
                        <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed font-medium" title={p.address}>
                            {p.address}
                        </p>
                      )}
                    </td>

                    {/* وضعیت */}
                    <td className="px-6 py-4">
                      {isEditing ? (
                        <select 
                            value={editForm?.status} 
                            onChange={(e) => setEditForm(prev => prev?({...prev, status: e.target.value as ParcelStatus}):null)} 
                            className="w-full p-2 text-[10px] border border-slate-300 rounded-lg outline-none font-black"
                        >
                            {PARCEL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      ) : (
                        <span className={`text-[10px] px-2 py-1 rounded-full border ${STATUS_COLORS[p.status]} font-black whitespace-nowrap`}>
                             {p.status}
                        </span>
                      )}
                    </td>

                    {/* تاریخ ارسال */}
                    <td className="px-6 py-4">
                        {isEditing ? (
                            <div className="space-y-1">
                                <input 
                                    value={editForm?.sendDate} 
                                    onChange={(e) => setEditForm(prev => prev?({...prev, sendDate: e.target.value}):null)} 
                                    className={`w-full p-2 text-[10px] border ${dateErrors.send ? 'border-red-500 ring-1 ring-red-200' : 'border-slate-300'} rounded-lg text-center font-bold`} 
                                />
                                {dateErrors.send && <p className="text-[8px] text-red-500 text-center font-bold">فرمت غلط</p>}
                            </div>
                        ) : (
                            <span className="text-[11px] font-bold text-slate-700 whitespace-nowrap">{p.sendDate}</span>
                        )}
                    </td>

                    {/* تاریخ تغییر وضعیت */}
                    <td className="px-6 py-4">
                        {isEditing ? (
                            <div className="space-y-1">
                                <input 
                                    value={editForm?.deliveryDate || ''} 
                                    disabled={editForm?.status === ParcelStatus.IN_PROGRESS}
                                    onChange={(e) => setEditForm(prev => prev?({...prev, deliveryDate: e.target.value}):null)} 
                                    className={`w-full p-2 text-[10px] border ${dateErrors.delivery ? 'border-red-500 ring-1 ring-red-200' : 'border-slate-300'} rounded-lg text-center font-bold disabled:bg-slate-100 disabled:opacity-50`} 
                                    placeholder="---"
                                />
                                {dateErrors.delivery && <p className="text-[8px] text-red-500 text-center font-bold">فرمت غلط</p>}
                            </div>
                        ) : (
                            <span className="text-[11px] font-bold text-brand-light whitespace-nowrap">{p.deliveryDate || '-'}</span>
                        )}
                    </td>

                    {/* توضیحات */}
                    <td className="px-6 py-4">
                        {isEditing ? (
                            <input 
                                value={editForm?.description || ''} 
                                onChange={(e) => setEditForm(prev => prev?({...prev, description: e.target.value}):null)} 
                                className="w-full p-2 text-[10px] border border-slate-300 rounded-lg outline-none font-medium" 
                                placeholder="..."
                            />
                        ) : (
                            <p className="text-[10px] text-slate-400 font-medium truncate max-w-[100px]" title={p.description}>
                                {p.description || '-'}
                            </p>
                        )}
                    </td>

                    {/* عملیات */}
                    <td className="px-6 py-4">
                      {isEditing ? (
                        <div className="flex justify-center gap-2">
                           <button onClick={saveEdit} className="p-2 bg-brand-light text-white rounded-xl shadow-lg hover:bg-brand-hover transition-all"><Save size={18}/></button>
                           <button onClick={() => setEditingId(null)} className="p-2 bg-white border border-slate-200 rounded-xl text-slate-400 hover:bg-slate-50 transition-all"><X size={18}/></button>
                        </div>
                      ) : (
                        <div className="flex justify-center">
                            <button 
                                onClick={() => startEdit(p)} 
                                className="p-2.5 text-slate-300 hover:text-brand-light hover:bg-brand-light/5 rounded-xl transition-all group"
                                title="به‌روزرسانی جامع مرسوله"
                            >
                                <Edit2 size={18} className="group-hover:scale-110 transition-transform" />
                            </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        
        {filteredData.length === 0 && (
            <div className="py-20 text-center space-y-3">
                <Truck size={48} className="mx-auto text-slate-200" />
                <p className="text-slate-400 font-bold">هیچ مرسوله‌ای با فیلترهای انتخابی یافت نشد.</p>
            </div>
        )}
      </div>

      <div className="p-6 bg-brand-light/5 border border-brand-light/10 rounded-3xl flex items-center gap-4 text-brand-dark">
          <AlertCircle size={20} className="text-brand-light" />
          <div className="text-xs font-bold leading-relaxed">
              <strong>راهنمای ویرایش:</strong> شما می‌توانید وضعیت مرسوله را در هر زمان تغییر دهید. اگر مرسوله‌ای به اشتباه «تحویل شده» ثبت شده، آن را به «در جریان» برگردانید تا تاریخ تحویل آن پاک شود.
          </div>
      </div>
    </div>
  );
};

export default Reports;
