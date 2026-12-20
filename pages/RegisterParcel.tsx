
import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Recipient, Parcel, ParcelStatus, ParcelTypeItem } from '../types';
import { 
    Search, 
    MapPin, 
    Plus, 
    PlusCircle, 
    Trash2, 
    CheckCircle, 
    Info, 
    User as UserIcon,
    ChevronDown,
    UserCheck,
    Edit3,
    Calendar
} from 'lucide-react';
import { getTodayJalali, isValidJalaliDate, persianToEnglishDigits } from '../utils/date';

interface RegisterParcelProps {
  recipients: Recipient[];
  parcelTypes: ParcelTypeItem[];
  onAddParcel: (parcel: Parcel, originalAddress?: string) => void;
  onDeleteAddress: (recipientName: string, address: string) => void;
}

const RegisterParcel: React.FC<RegisterParcelProps> = ({ recipients, parcelTypes, onAddParcel, onDeleteAddress }) => {
  const today = getTodayJalali();
  
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [originalAddress, setOriginalAddress] = useState<string | undefined>(undefined);
  const [tracking, setTracking] = useState('');
  const [sendDate, setSendDate] = useState(today);
  const [type, setType] = useState<string>(parcelTypes[0]?.name || '');
  const [description, setDescription] = useState('');
  const [showRecipientsList, setShowRecipientsList] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [dateError, setDateError] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (parcelTypes.length > 0 && !type) {
        setType(parcelTypes[0].name);
    }
  }, [parcelTypes]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowRecipientsList(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredRecipients = useMemo(() => {
    if (!name) return recipients;
    return recipients.filter(r => r.name.toLowerCase().includes(name.toLowerCase()));
  }, [name, recipients]);

  const selectedRecipient = recipients.find(r => r.name === name);
  const isNewRecipient = name.length > 2 && !selectedRecipient;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanDate = persianToEnglishDigits(sendDate);
    
    if (!name || !address || !tracking) return;
    if (!isValidJalaliDate(cleanDate)) {
      setDateError(true);
      return;
    }

    const newParcel: Parcel = {
      id: Math.random().toString(36).substr(2, 9),
      recipientName: name,
      address,
      trackingNumber: tracking,
      type,
      sendDate: cleanDate,
      status: ParcelStatus.IN_PROGRESS,
      description
    };

    onAddParcel(newParcel, originalAddress);
    setSuccessMsg('مرسوله با موفقیت ثبت شد.');
    
    setName('');
    setAddress('');
    setOriginalAddress(undefined);
    setTracking('');
    setSendDate(today);
    setDescription('');
    setDateError(false);

    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const handleSelectRecipient = (r: Recipient) => {
    setName(r.name);
    setShowRecipientsList(false);
    if (r.addresses.length > 0) {
        setAddress(r.addresses[0]);
        setOriginalAddress(r.addresses[0]);
    } else {
        setAddress('');
        setOriginalAddress(undefined);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in slide-in-from-bottom-4 duration-500 pb-20 text-right">
      <header>
        <h1 className="text-3xl font-black text-brand-dark">ثبت مرسوله جدید</h1>
        <p className="text-slate-500 mt-1 font-medium">اطلاعات مرسوله را وارد و حواله را صادر کنید</p>
      </header>

      {successMsg && (
        <div className="p-4 bg-green-100 border border-green-200 text-green-800 rounded-2xl flex items-center gap-3 animate-pulse shadow-sm">
            <CheckCircle size={20} />
            <span className="font-bold">{successMsg}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white p-8 rounded-3xl shadow-md border border-slate-200 space-y-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-2" ref={dropdownRef}>
            <label className="text-sm font-black text-slate-700 flex items-center justify-between px-1">
                <span className="flex items-center gap-2">
                    <UserIcon size={16} className="text-brand-light" />
                    نام گیرنده
                </span>
                {isNewRecipient && (
                    <span className="text-[10px] bg-brand-light/10 text-brand-dark px-2 py-0.5 rounded-full animate-in fade-in">
                        گیرنده جدید
                    </span>
                )}
            </label>
            <div className="relative">
              <input
                type="text"
                value={name}
                onChange={(e) => {
                    setName(e.target.value);
                    setShowRecipientsList(true);
                }}
                onFocus={() => setShowRecipientsList(true)}
                className="w-full p-4 pr-12 pl-10 bg-white border border-slate-300 rounded-2xl focus:ring-2 focus:ring-brand-light outline-none transition-all text-slate-900 font-bold placeholder-slate-400 shadow-sm"
                placeholder="انتخاب از لیست یا تایپ نام جدید..."
                required
              />
              <UserIcon className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <ChevronDown className={`absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 transition-transform ${showRecipientsList ? 'rotate-180' : ''}`} size={18} />
              
              {showRecipientsList && (
                <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 max-h-[250px] overflow-y-auto">
                  {filteredRecipients.length > 0 ? (
                    filteredRecipients.map((r) => (
                      <button
                        key={r.name}
                        type="button"
                        onClick={() => handleSelectRecipient(r)}
                        className="w-full flex items-center justify-between px-4 py-3 text-right hover:bg-brand-light/5 text-slate-800 border-b border-slate-50 last:border-0 transition-colors group"
                      >
                        <div className="flex items-center gap-3">
                            <UserCheck size={16} className="text-brand-light" />
                            <span className="font-bold">{r.name}</span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-medium">
                            {r.addresses.length} نشانی
                        </span>
                      </button>
                    ))
                  ) : (
                    <div className="p-4 text-center text-slate-400 text-sm italic">
                        موردی یافت نشد. نام را تایپ کنید تا جدید ثبت شود.
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-black text-slate-700 flex items-center gap-2 px-1">
                <Info size={16} className="text-brand-light" />
                شماره پیگیری
            </label>
            <input
              type="text"
              value={tracking}
              onChange={(e) => setTracking(e.target.value)}
              className="w-full p-4 bg-white border border-slate-300 rounded-2xl focus:ring-2 focus:ring-brand-light outline-none transition-all text-slate-900 font-bold placeholder-slate-400 shadow-sm"
              placeholder="کد پیگیری سیستمی..."
              required
            />
          </div>
        </div>

        <div className="space-y-4">
          <label className="text-sm font-black text-slate-700 flex items-center gap-2 px-1">
              <MapPin size={16} className="text-brand-light" />
              نشانی دقیق گیرنده
          </label>
          
          <div className="flex flex-wrap items-center gap-2">
            {selectedRecipient && selectedRecipient.addresses.map((addr) => (
                <div 
                    key={addr} 
                    className={`group relative flex items-center gap-2 px-4 py-2 rounded-xl border transition-all cursor-pointer text-sm font-bold shadow-sm ${
                        originalAddress === addr 
                        ? 'bg-brand-light text-white border-brand-light' 
                        : 'bg-white text-slate-600 border-slate-200 hover:border-brand-light hover:text-brand-light'
                    }`}
                    onClick={() => { setAddress(addr); setOriginalAddress(addr); }}
                >
                    <span className="max-w-[200px] truncate">{addr}</span>
                </div>
            ))}
            
            {selectedRecipient && (
                <button
                    type="button"
                    onClick={() => { setAddress(''); setOriginalAddress(undefined); }}
                    className="flex items-center gap-1 text-xs font-black text-white bg-green-500 hover:bg-green-600 px-4 py-2 rounded-xl transition-all shadow-md active:scale-95"
                >
                    <Plus size={16} className="stroke-[3]" />
                    نشانی جدید
                </button>
            )}
          </div>

          <div className="relative group">
            <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full p-5 pr-12 bg-white border border-slate-300 rounded-2xl focus:ring-2 focus:ring-brand-light outline-none min-h-[140px] resize-none transition-all text-slate-900 font-bold leading-relaxed shadow-sm"
                placeholder="نشانی را اینجا وارد کنید..."
                required
            />
            <Edit3 className="absolute right-4 top-5 text-slate-300 group-focus-within:text-brand-light" size={20} />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-2">
                <label className="text-sm font-black text-slate-700 px-1 flex items-center gap-2">
                    <Calendar size={16} className="text-brand-light" />
                    تاریخ ارسال (شمسی)
                </label>
                <input
                    type="text"
                    value={sendDate}
                    onChange={(e) => setSendDate(e.target.value)}
                    className={`w-full p-4 bg-white border ${dateError ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-300'} rounded-2xl focus:ring-2 focus:ring-brand-light outline-none text-slate-900 font-bold shadow-sm text-right`}
                    placeholder="۱۴۰۳/۰۱/۰۱"
                    required
                />
            </div>

            <div className="space-y-2">
                <label className="text-sm font-black text-slate-700 px-1">نوع مرسوله</label>
                <div className="relative">
                    <select
                        value={type}
                        onChange={(e) => setType(e.target.value)}
                        className="w-full p-4 bg-white border border-slate-300 rounded-2xl focus:ring-2 focus:ring-brand-light outline-none appearance-none cursor-pointer text-slate-900 font-bold shadow-sm"
                    >
                        {parcelTypes.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                    </select>
                    <ChevronDown className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                </div>
            </div>

            <div className="space-y-2">
                <label className="text-sm font-black text-slate-700 px-1">توضیحات اختیاری</label>
                <input
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full p-4 bg-white border border-slate-300 rounded-2xl focus:ring-2 focus:ring-brand-light outline-none text-slate-900 font-bold shadow-sm"
                    placeholder="ملاحظات..."
                />
            </div>
        </div>

        <div className="pt-4">
            <button
                type="submit"
                className="w-full py-5 bg-brand-light hover:bg-brand-hover text-white font-black text-lg rounded-2xl shadow-xl shadow-brand-light/30 transition-all flex items-center justify-center gap-3 group active:scale-[0.97]"
            >
                <PlusCircle size={26} className="group-hover:rotate-90 transition-transform duration-300" />
                ثبت و صدور حواله مرسوله
            </button>
        </div>
      </form>
    </div>
  );
};

export default RegisterParcel;
