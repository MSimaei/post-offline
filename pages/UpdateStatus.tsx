
import React, { useState, useMemo } from 'react';
import { Parcel, ParcelStatus } from '../types';
import { 
    Search, 
    Truck, 
    CheckCircle2, 
    XCircle, 
    ChevronLeft, 
    MapPin, 
    User, 
    Tag, 
    Calendar,
    MessageSquare,
    ArrowRight,
    Clock,
    // Fix: Added missing Package icon import
    Package
} from 'lucide-react';
import { STATUS_COLORS } from '../constants';
import { getTodayJalali, formatToPersianDigits, isValidJalaliDate, persianToEnglishDigits } from '../utils/date';

interface UpdateStatusProps {
  parcels: Parcel[];
  onUpdateParcel: (parcel: Parcel) => void;
}

const UpdateStatus: React.FC<UpdateStatusProps> = ({ parcels, onUpdateParcel }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [deliveryDate, setDeliveryDate] = useState(getTodayJalali());
  const [dateError, setDateError] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const inProgressParcels = useMemo(() => {
    return parcels.filter(p => p.status === ParcelStatus.IN_PROGRESS && (
        p.recipientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.trackingNumber.toLowerCase().includes(searchTerm.toLowerCase())
    ));
  }, [parcels, searchTerm]);

  const selectedParcel = useMemo(() => 
    parcels.find(p => p.id === selectedId), 
    [parcels, selectedId]
  );

  const handleUpdate = (status: ParcelStatus) => {
    if (!selectedParcel) return;

    const cleanDate = persianToEnglishDigits(deliveryDate);
    if (!isValidJalaliDate(cleanDate)) {
        setDateError(true);
        return;
    }

    const updated: Parcel = {
      ...selectedParcel,
      status,
      deliveryDate: status === ParcelStatus.DELIVERED ? cleanDate : undefined,
      description: description || selectedParcel.description
    };

    onUpdateParcel(updated);
    setSuccessMsg(`وضعیت مرسوله با موفقیت به‌روزرسانی شد.`);
    setSelectedId(null);
    setDescription('');
    setDeliveryDate(getTodayJalali());
    setDateError(false);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleSelectParcel = (id: string) => {
      setSelectedId(id);
      setDeliveryDate(getTodayJalali());
      setDateError(false);
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 text-right">
      <header>
        <h1 className="text-3xl font-black text-brand-dark">به‌روزرسانی وضعیت تحویل</h1>
        <p className="text-slate-500 mt-1 font-medium">تغییر وضعیت مرسوله‌های در جریان به تحویل شده یا ناموفق</p>
      </header>

      {successMsg && (
        <div className="p-4 bg-brand-light/20 border border-brand-light text-brand-dark rounded-2xl flex items-center gap-3 animate-bounce shadow-sm">
            <CheckCircle2 size={20} />
            <span className="font-bold">{successMsg}</span>
        </div>
      )}

      {!selectedId ? (
        <div className="space-y-6">
          <div className="relative max-w-xl">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full p-4 pr-12 bg-white border border-slate-300 rounded-2xl shadow-sm focus:ring-2 focus:ring-brand-light outline-none transition-all text-slate-900 font-bold"
              placeholder="جستجو بر اساس نام گیرنده یا کد رهگیری..."
            />
            <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {inProgressParcels.map(p => (
              <div 
                key={p.id} 
                onClick={() => handleSelectParcel(p.id)}
                className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:shadow-md hover:border-brand-light transition-all cursor-pointer group flex flex-col justify-between"
              >
                <div>
                    <div className="flex justify-between items-start mb-4">
                        <div className="p-3 rounded-2xl bg-brand-light/10 text-brand-dark">
                            <Truck size={24} />
                        </div>
                        <span className={`text-[10px] px-2 py-1 rounded-full border ${STATUS_COLORS[p.status]} font-bold`}>
                            {p.status}
                        </span>
                    </div>
                    <h3 className="font-bold text-slate-900 text-lg mb-1">{p.recipientName}</h3>
                    <div className="flex items-center gap-3 mb-4">
                        <p className="text-xs text-slate-400 flex items-center gap-1">
                            <Tag size={12} />
                            #{p.trackingNumber}
                        </p>
                        <p className="text-[10px] text-brand-light font-bold flex items-center gap-1">
                            <Calendar size={10} />
                            ارسال: {p.sendDate}
                        </p>
                    </div>
                    <p className="text-sm text-slate-600 line-clamp-2 mb-4 leading-relaxed font-medium">
                        <MapPin size={14} className="inline ml-1 text-brand-light" />
                        {p.address}
                    </p>
                </div>
                <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-brand-dark font-black text-sm">
                    <span>به‌روزرسانی</span>
                    <ChevronLeft size={16} className="group-hover:translate-x-[-4px] transition-transform" />
                </div>
              </div>
            ))}

            {inProgressParcels.length === 0 && (
                <div className="col-span-full py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200 text-center text-slate-400">
                    <Truck size={48} className="mx-auto mb-3 opacity-20" />
                    <p className="font-bold">مرسوله در جریانی یافت نشد.</p>
                </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
                <button 
                    onClick={() => setSelectedId(null)}
                    className="flex items-center gap-2 text-slate-500 hover:text-brand-dark transition-all font-bold"
                >
                    <ArrowRight size={20} />
                    <span>بازگشت به لیست</span>
                </button>
                <div className="flex items-center gap-2">
                    <span className="text-slate-400 text-sm font-bold">شناسه مرسوله: {selectedParcel?.id}</span>
                </div>
            </div>

            <div className="p-8 grid grid-cols-1 lg:grid-cols-3 gap-12">
                <div className="lg:col-span-2 space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        <div className="space-y-1">
                            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">نام گیرنده</span>
                            <div className="flex items-center gap-2 text-slate-900 font-black text-xl">
                                <User size={20} className="text-brand-light" />
                                {selectedParcel?.recipientName}
                            </div>
                        </div>
                        <div className="space-y-1">
                            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">شماره پیگیری</span>
                            <div className="flex items-center gap-2 text-slate-900 font-bold text-lg">
                                <Tag size={20} className="text-brand-light" />
                                {selectedParcel?.trackingNumber}
                            </div>
                        </div>
                        <div className="space-y-1">
                            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">نوع مرسوله</span>
                            <div className="flex items-center gap-2 text-slate-900 font-bold">
                                <Package size={18} className="text-brand-light" />
                                {selectedParcel?.type}
                            </div>
                        </div>
                        <div className="space-y-1">
                            <span className="text-xs font-black text-slate-400 uppercase tracking-wider">تاریخ ارسال</span>
                            <div className="flex items-center gap-2 text-slate-900 font-bold">
                                <Clock size={18} className="text-brand-light" />
                                {selectedParcel?.sendDate}
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <span className="text-xs font-black text-slate-400 uppercase tracking-wider">نشانی گیرنده</span>
                        <div className="bg-slate-50 p-5 rounded-2xl text-slate-800 leading-relaxed border border-slate-200 font-bold text-lg shadow-inner">
                            {selectedParcel?.address}
                        </div>
                    </div>

                    <div className="space-y-3">
                        <label className="text-sm font-black text-slate-700 flex items-center gap-2">
                            <MessageSquare size={16} className="text-brand-light" />
                            توضیحات تکمیلی (علت عدم تحویل و غیره)
                        </label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full p-4 bg-slate-50 border border-slate-300 rounded-2xl focus:ring-2 focus:ring-brand-light outline-none min-h-[120px] transition-all text-slate-900 font-bold resize-none shadow-sm"
                            placeholder="در صورت تحویل ناموفق حتماً علت را ذکر کنید..."
                        />
                    </div>
                </div>

                <div className="bg-brand-dark p-8 rounded-3xl flex flex-col justify-start gap-6 h-fit shadow-2xl shadow-brand-dark/30 text-white sticky top-4">
                    <div className="space-y-4">
                        <h4 className="text-center font-black text-brand-light text-lg flex items-center justify-center gap-2">
                            <CheckCircle2 size={20} />
                            ثبت وضعیت نهایی
                        </h4>
                        
                        <div className="space-y-2">
                            <label className="text-xs font-black text-slate-300 pr-1 flex items-center gap-2">
                                <Calendar size={14} className="text-brand-light" />
                                تاریخ تغییر وضعیت (شمسی)
                            </label>
                            <input
                                type="text"
                                value={deliveryDate}
                                onChange={(e) => setDeliveryDate(e.target.value)}
                                className={`w-full p-3 bg-white/10 border ${dateError ? 'border-red-400' : 'border-white/20'} rounded-xl focus:ring-2 focus:ring-brand-light outline-none text-white font-bold text-center placeholder-white/30`}
                                placeholder="۱۴۰۳/۰۱/۰۱"
                            />
                            {dateError && <p className="text-[10px] text-red-400 font-black text-center animate-pulse">فرمت تاریخ نامعتبر است</p>}
                        </div>
                    </div>

                    <div className="space-y-3 pt-2">
                        <button 
                            onClick={() => handleUpdate(ParcelStatus.DELIVERED)}
                            className="w-full py-4 bg-green-500 hover:bg-green-600 text-white font-black rounded-2xl flex items-center justify-center gap-3 shadow-lg transition-all active:scale-[0.98]"
                        >
                            <CheckCircle2 size={24} />
                            تحویل با موفقیت
                        </button>
                        <button 
                            onClick={() => handleUpdate(ParcelStatus.FAILED)}
                            className="w-full py-4 bg-red-500 hover:bg-red-600 text-white font-black rounded-2xl flex items-center justify-center gap-3 shadow-lg transition-all active:scale-[0.98]"
                        >
                            <XCircle size={24} />
                            تحویل ناموفق
                        </button>
                    </div>

                    <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                        <p className="text-[11px] text-center text-slate-300 font-medium leading-relaxed">
                            اطمینان حاصل کنید که تاریخ وارد شده با زمان واقعی تحویل مطابقت دارد.
                        </p>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default UpdateStatus;
