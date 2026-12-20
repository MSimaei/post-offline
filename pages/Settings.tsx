
import React, { useState, useRef } from 'react';
import { UserAccount, ParcelTypeItem, UserRole, Parcel, Recipient, ParcelStatus } from '../types';
import { 
  Users, 
  Settings as SettingsIcon, 
  Plus, 
  Trash2, 
  User as UserIcon, 
  Key, 
  CheckCircle2, 
  Package,
  FileDown,
  Upload,
  Loader2,
  AlertCircle,
  FileText,
  AlertTriangle,
  ShieldAlert,
  X
} from 'lucide-react';
import { importParcelsApi, resetDatabaseApi, getAuth, clearAuth } from '../utils/storage';
import { normalizeDate, isValidJalaliDate, getTodayJalali } from '../utils/date';

interface SettingsProps {
  users: UserAccount[];
  parcelTypes: ParcelTypeItem[];
  onSaveUser: (user: UserAccount) => Promise<void>;
  onDeleteUser: (username: string) => Promise<void>;
  onSaveParcelType: (name: string) => Promise<void>;
  onDeleteParcelType: (id: number) => Promise<void>;
}

const Settings: React.FC<SettingsProps> = ({
  users,
  parcelTypes,
  onSaveUser,
  onDeleteUser,
  onSaveParcelType,
  onDeleteParcelType
}) => {
  const [activeTab, setActiveTab] = useState<'users' | 'parcels' | 'import' | 'danger'>('users');
  const [newUserName, setNewUserName] = useState('');
  const [newUserPass, setNewUserPass] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>(UserRole.USER);
  const [newTypeName, setNewTypeName] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [importLogs, setImportLogs] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ریست دیتابیس
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetAdminPass, setResetAdminPass] = useState('');
  const [resetPhrase, setResetPhrase] = useState('');
  const [isResetting, setIsResetting] = useState(false);
  const CONFIRM_PHRASE = "حذف کامل اطلاعات";

  const auth = getAuth();

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 4000);
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserPass) return;
    await onSaveUser({ username: newUserName, password: newUserPass, role: newUserRole });
    setNewUserName('');
    setNewUserPass('');
    showSuccess(`کاربر ${newUserName} با موفقیت ثبت/به‌روزرسانی شد.`);
  };

  const handleAddType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTypeName) return;
    await onSaveParcelType(newTypeName);
    setNewTypeName('');
    showSuccess(`نوع مرسوله "${newTypeName}" اضافه شد.`);
  };

  const handleResetDatabase = async () => {
    if (resetPhrase !== CONFIRM_PHRASE) return;
    
    setIsResetting(true);
    try {
        const success = await resetDatabaseApi(resetAdminPass, auth.username || 'admin');
        if (success) {
            alert("تمام اطلاعات با موفقیت پاک شد. سیستم مجدداً راه اندازی می‌شود.");
            clearAuth();
            window.location.reload();
        } else {
            alert("خطا: رمز عبور ادمین اشتباه است.");
        }
    } catch (err) {
        alert("خطا در برقراری ارتباط با سرور.");
    } finally {
        setIsResetting(false);
    }
  };

  const downloadTemplate = () => {
    const headers = ["نام گیرنده", "نشانی", "کد رهگیری", "نوع مرسوله", "تاریخ ارسال", "وضعیت", "تاریخ تحویل", "توضیحات"];
    const BOM = "\uFEFF";
    const csvContent = headers.join(",") + "\n" + "نام نمونه,آدرس نمونه,12345678,چک,1403/01/01,در جریان,,توضیح نمونه";
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", "template_import.csv");
    link.click();
  };

  // تابع کمکی برای پارس کردن سطرهای CSV به صورت استاندارد (پشتیبانی از کوتیشن)
  const parseCSVLine = (line: string) => {
    const result = [];
    let cur = '';
    let inQuote = false;
    for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"') inQuote = !inQuote;
        else if (char === ',' && !inQuote) {
            result.push(cur.trim());
            cur = '';
        } else cur += char;
    }
    result.push(cur.trim());
    return result;
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportLogs([]);
    const reader = new FileReader();
    reader.onload = async (event) => {
        try {
            const text = event.target?.result as string;
            const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
            
            if (lines.length <= 1) throw new Error("فایل خالی است یا فقط هدر دارد.");

            const dataLines = lines.slice(1);
            const importedParcels: Parcel[] = [];
            const tempRecipients: Record<string, Set<string>> = {};
            const logs: string[] = [];

            dataLines.forEach((line, index) => {
                const columns = parseCSVLine(line);
                if (columns.length < 3) return;

                const [name, address, tracking, type, rawSendDate, status, rawDeliveryDate, desc] = columns;
                
                // تبدیل هوشمند تاریخ ارسال و تحویل
                const sDate = normalizeDate(rawSendDate);
                const dDate = rawDeliveryDate ? normalizeDate(rawDeliveryDate) : undefined;

                if (!sDate || !isValidJalaliDate(sDate)) {
                    logs.push(`ردیف ${index + 2}: تاریخ ارسال (${rawSendDate}) نامعتبر بود و به امروز تغییر یافت.`);
                }

                const parcelId = Math.random().toString(36).substr(2, 9);
                importedParcels.push({
                    id: parcelId,
                    recipientName: name || "بدون نام",
                    address: address || "بدون نشانی",
                    trackingNumber: tracking || "0",
                    type: type || 'سایر',
                    sendDate: isValidJalaliDate(sDate) ? sDate : getTodayJalali(),
                    status: (status as ParcelStatus) || ParcelStatus.IN_PROGRESS,
                    deliveryDate: dDate && isValidJalaliDate(dDate) ? dDate : undefined,
                    description: desc || ""
                });

                if (name) {
                    if (!tempRecipients[name]) tempRecipients[name] = new Set();
                    if (address) tempRecipients[name].add(address);
                }
            });

            const recipientsToUpload: Recipient[] = Object.keys(tempRecipients).map(name => ({
                name,
                addresses: Array.from(tempRecipients[name])
            }));

            await importParcelsApi({ parcels: importedParcels, recipients: recipientsToUpload });
            setImportLogs(logs);
            showSuccess(`${importedParcels.length} مرسوله با موفقیت وارد شد. تمام فرمت‌های تاریخ میلادی شناسایی و اصلاح شدند.`);
            
            setTimeout(() => window.location.reload(), 3000);
        } catch (err: any) {
            alert("خطا در پردازش فایل: " + err.message);
        } finally {
            setIsImporting(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };
    reader.readAsText(file, 'UTF-8');
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 text-right pb-20">
      <header>
        <h1 className="text-3xl font-black text-brand-dark flex items-center gap-3">
          <SettingsIcon size={32} />
          تنظیمات سیستم
        </h1>
        <p className="text-slate-500 mt-1 font-medium">مدیریت دسترسی‌ها و تعاریف پایه سامانه</p>
      </header>

      {successMsg && (
        <div className="p-4 bg-green-100 border border-green-200 text-green-800 rounded-2xl flex items-center gap-3 animate-bounce shadow-sm">
          <CheckCircle2 size={20} />
          <span className="font-bold">{successMsg}</span>
        </div>
      )}

      <div className="flex gap-2 border-b border-slate-200">
        <button 
          onClick={() => setActiveTab('users')}
          className={`px-6 py-3 font-bold text-sm transition-all border-b-2 ${activeTab === 'users' ? 'border-brand-light text-brand-light' : 'border-transparent text-slate-400'}`}
        >
          مدیریت کاربران
        </button>
        <button 
          onClick={() => setActiveTab('parcels')}
          className={`px-6 py-3 font-bold text-sm transition-all border-b-2 ${activeTab === 'parcels' ? 'border-brand-light text-brand-light' : 'border-transparent text-slate-400'}`}
        >
          تعریف انواع مرسوله
        </button>
        <button 
          onClick={() => setActiveTab('import')}
          className={`px-6 py-3 font-bold text-sm transition-all border-b-2 ${activeTab === 'import' ? 'border-brand-light text-brand-light' : 'border-transparent text-slate-400'}`}
        >
          درون‌ریزی (Import)
        </button>
        <button 
          onClick={() => setActiveTab('danger')}
          className={`px-6 py-3 font-bold text-sm transition-all border-b-2 ${activeTab === 'danger' ? 'border-red-500 text-red-500' : 'border-transparent text-slate-400'}`}
        >
          عملیات حساس
        </button>
      </div>

      {activeTab === 'users' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 sticky top-4">
              <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2">
                <Plus size={20} className="text-brand-light" />
                افزودن یا تغییر رمز کاربر
              </h3>
              <form onSubmit={handleAddUser} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 pr-1">نام کاربری</label>
                  <input 
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-light outline-none font-bold"
                    placeholder="نام کاربری..."
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 pr-1">رمز عبور (جدید)</label>
                  <input 
                    type="password"
                    value={newUserPass}
                    onChange={(e) => setNewUserPass(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-light outline-none font-bold"
                    placeholder="********"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 pr-1">نقش کاربری</label>
                  <select 
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none font-bold"
                  >
                    <option value={UserRole.USER}>کاربر عادی (اپراتور)</option>
                    <option value={UserRole.ADMIN}>مدیر سیستم</option>
                  </select>
                </div>
                <button 
                  type="submit"
                  className="w-full py-3 bg-brand-light text-white font-black rounded-xl hover:bg-brand-hover transition-all shadow-lg shadow-brand-light/20"
                >
                  ذخیره اطلاعات کاربر
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              <table className="w-full text-right">
                <thead className="bg-slate-50 border-b border-slate-100">
                  <tr>
                    <th className="p-4 text-xs font-black text-slate-400">نام کاربری</th>
                    <th className="p-4 text-xs font-black text-slate-400">نقش</th>
                    <th className="p-4 text-xs font-black text-slate-400 text-left">عملیات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {users.map(u => (
                    <tr key={u.username} className="hover:bg-slate-50/50 transition-colors">
                      <td className="p-4 font-bold text-slate-800 flex items-center gap-2">
                        <UserIcon size={16} className="text-slate-300" />
                        {u.username}
                      </td>
                      <td className="p-4">
                        <span className={`text-[10px] px-2 py-1 rounded-full font-black ${u.role === UserRole.ADMIN ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                          {u.role === UserRole.ADMIN ? 'مدیر' : 'اپراتور'}
                        </span>
                      </td>
                      <td className="p-4 text-left">
                        <div className="flex justify-end gap-2">
                          <button 
                            onClick={() => { setNewUserName(u.username); setNewUserRole(u.role); }}
                            className="p-2 text-brand-light hover:bg-brand-light/10 rounded-lg transition-all"
                            title="تغییر رمز"
                          >
                            <Key size={18} />
                          </button>
                          {u.username !== 'admin' && (
                            <button 
                              onClick={() => onDeleteUser(u.username)}
                              className="p-2 text-red-400 hover:bg-red-50 rounded-lg transition-all"
                              title="حذف کاربر"
                            >
                              <Trash2 size={18} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : activeTab === 'parcels' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1">
            <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 sticky top-4">
              <h3 className="text-lg font-black text-slate-800 mb-6 flex items-center gap-2">
                <Package size={20} className="text-brand-light" />
                افزودن نوع جدید
              </h3>
              <form onSubmit={handleAddType} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 pr-1">عنوان مرسوله</label>
                  <input 
                    value={newTypeName}
                    onChange={(e) => setNewTypeName(e.target.value)}
                    className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-light outline-none font-bold"
                    placeholder="مثال: پاکت پیشتاز..."
                  />
                </div>
                <button 
                  type="submit"
                  className="w-full py-3 bg-green-600 text-white font-black rounded-xl hover:bg-green-700 transition-all shadow-lg shadow-green-600/20"
                >
                  ثبت در سیستم
                </button>
              </form>
            </div>
          </div>

          <div className="lg:col-span-2">
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                {parcelTypes.map(t => (
                  <div key={t.id} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-white flex items-center justify-center text-brand-dark font-black shadow-sm border border-slate-100">
                        {t.name[0]}
                      </div>
                      <span className="font-bold text-slate-800">{t.name}</span>
                    </div>
                    <button 
                      onClick={() => onDeleteParcelType(t.id)}
                      className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : activeTab === 'import' ? (
        <div className="max-w-3xl mx-auto space-y-8 animate-in slide-in-from-bottom-4">
            <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
                <div className="flex items-center gap-4 text-brand-dark">
                    <div className="p-3 bg-brand-light/10 rounded-2xl text-brand-light">
                        <Upload size={32} />
                    </div>
                    <div>
                        <h3 className="text-xl font-black">ورود دسته‌جمعی اطلاعات</h3>
                        <p className="text-sm text-slate-500 font-medium">اطلاعات را از فایل اکسل (CSV) به سامانه منتقل کنید</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                        <h4 className="font-black text-slate-800 flex items-center gap-2">
                            <FileDown size={18} className="text-brand-light" />
                            ۱. دریافت قالب نمونه
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed">ابتدا فایل نمونه را دانلود کرده و اطلاعات خود را دقیقاً در همین ستون‌ها کپی کنید.</p>
                        <button 
                            onClick={downloadTemplate}
                            className="w-full py-2 bg-white border border-slate-300 rounded-xl text-xs font-bold hover:bg-slate-100 transition-all"
                        >
                            دانلود فایل نمونه CSV
                        </button>
                    </div>
                    
                    <div className="p-6 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
                        <h4 className="font-black text-slate-800 flex items-center gap-2">
                            <Upload size={18} className="text-green-600" />
                            ۲. بارگذاری فایل نهایی
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed">فایل را انتخاب کنید. سیستم ما تفاوت بین ماه و روز را در تاریخ‌های میلادی مختلف (حتی در یک سطر) به طور هوشمند تشخیص می‌دهد.</p>
                        <input 
                            type="file" 
                            accept=".csv" 
                            className="hidden" 
                            ref={fileInputRef} 
                            onChange={handleFileChange}
                        />
                        <button 
                            onClick={() => fileInputRef.current?.click()}
                            disabled={isImporting}
                            className="w-full py-2 bg-green-600 text-white rounded-xl text-xs font-bold hover:bg-green-700 transition-all flex items-center justify-center gap-2"
                        >
                            {isImporting ? <Loader2 className="animate-spin" size={16} /> : 'انتخاب و شروع بارگذاری'}
                        </button>
                    </div>
                </div>

                {importLogs.length > 0 && (
                    <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl space-y-2 max-h-40 overflow-y-auto custom-scrollbar">
                        <div className="flex items-center gap-2 text-amber-700 font-bold text-xs mb-2">
                            <AlertTriangle size={14} />
                            هشدارها و گزارش پردازش:
                        </div>
                        {importLogs.map((log, i) => (
                            <p key={i} className="text-[10px] text-amber-600 font-medium">● {log}</p>
                        ))}
                    </div>
                )}

                <div className="p-4 bg-blue-50 border border-blue-100 rounded-2xl space-y-2">
                    <div className="flex items-center gap-2 text-blue-700 font-bold text-sm">
                        <ShieldAlert size={16} />
                        تشخیص هوشمند تاریخ (Smart Date Recognition):
                    </div>
                    <ul className="text-[11px] text-blue-600 space-y-1 list-disc list-inside font-medium leading-relaxed pr-2">
                        <li>سیستم ما تفاوت فرمت‌های <strong>M/D/Y</strong> و <strong>D/M/Y</strong> را بر اساس مقادیر ستون‌ها تشخیص می‌دهد.</li>
                        <li>حتی اگر تاریخ ارسال و تحویل فرمت‌های متفاوتی داشته باشند (مثل فایل شما)، تبدیل به درستی انجام می‌شود.</li>
                        <li>پیشنهاد می‌شود از اعداد انگلیسی در فایل اکسل استفاده کنید، هرچند سیستم اعداد فارسی را نیز پشتیبانی می‌کند.</li>
                    </ul>
                </div>
            </div>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-8 animate-in slide-in-from-bottom-4">
            <div className="bg-white p-10 rounded-3xl border border-red-100 shadow-xl shadow-red-500/5 space-y-8">
                <div className="flex flex-col items-center text-center gap-4">
                    <div className="p-5 bg-red-50 rounded-full text-red-500 animate-pulse">
                        <ShieldAlert size={64} />
                    </div>
                    <div className="space-y-2">
                        <h3 className="text-2xl font-black text-red-600">پاکسازی کامل پایگاه داده</h3>
                        <p className="text-sm text-slate-500 font-bold leading-relaxed">
                            این عملیات تمامی مرسوله‌ها و سوابق گیرندگان را برای همیشه حذف می‌کند.
                            <br />
                            کاربران و انواع مرسوله باقی خواهند ماند.
                        </p>
                    </div>
                </div>

                <div className="p-6 bg-red-50 rounded-2xl border border-red-100 space-y-4">
                    <h4 className="font-black text-red-800 flex items-center gap-2 text-sm">
                        <AlertTriangle size={18} />
                        هشدار امنیتی:
                    </h4>
                    <p className="text-xs text-red-700 leading-relaxed font-medium">
                        این فرآیند غیرقابل بازگشت است. لطفاً پیش از انجام، از دیتابیس خود نسخه پشتیبان تهیه کنید.
                    </p>
                </div>

                <button 
                    onClick={() => setShowResetModal(true)}
                    className="w-full py-5 bg-red-600 text-white font-black text-lg rounded-2xl hover:bg-red-700 transition-all shadow-xl shadow-red-600/20 active:scale-95 flex items-center justify-center gap-3"
                >
                    <Trash2 size={24} />
                    شروع فرآیند پاکسازی دیتابیس
                </button>
            </div>
        </div>
      )}

      {/* Modal تأیید دو مرحله‌ای */}
      {showResetModal && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
            <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95">
                <div className="p-6 bg-red-600 text-white flex justify-between items-center">
                    <div className="flex items-center gap-3">
                        <AlertTriangle size={24} />
                        <h2 className="text-xl font-black">تأیید نهایی عملیات</h2>
                    </div>
                    <button onClick={() => setShowResetModal(false)} className="p-2 hover:bg-white/10 rounded-xl transition-all">
                        <X size={24} />
                    </button>
                </div>
                
                <div className="p-8 space-y-6 text-right">
                    <div className="space-y-3">
                        <label className="text-sm font-black text-slate-700">۱. رمز عبور ادمین را وارد کنید:</label>
                        <div className="relative">
                            <input 
                                type="password"
                                value={resetAdminPass}
                                onChange={(e) => setResetAdminPass(e.target.value)}
                                className="w-full p-4 bg-slate-50 border border-slate-300 rounded-2xl focus:ring-2 focus:ring-red-500 outline-none font-bold text-slate-900"
                                placeholder="********"
                            />
                            <Key className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
                        </div>
                    </div>

                    <div className="space-y-3">
                        <label className="text-sm font-black text-slate-700 leading-relaxed">
                            ۲. برای تأیید عبارت <span className="text-red-600 select-all font-black">"{CONFIRM_PHRASE}"</span> را تایپ کنید:
                        </label>
                        <input 
                            value={resetPhrase}
                            onChange={(e) => setResetPhrase(e.target.value)}
                            className="w-full p-4 bg-slate-50 border border-slate-300 rounded-2xl focus:ring-2 focus:ring-red-500 outline-none font-bold text-slate-900"
                            placeholder="..."
                        />
                    </div>
                </div>

                <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-4">
                    <button 
                        onClick={handleResetDatabase}
                        disabled={resetPhrase !== CONFIRM_PHRASE || !resetAdminPass || isResetting}
                        className="flex-1 py-4 bg-red-600 hover:bg-red-700 disabled:bg-slate-300 text-white font-black rounded-2xl shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2"
                    >
                        {isResetting ? <Loader2 className="animate-spin" size={20} /> : 'تأیید و حذف نهایی'}
                    </button>
                    <button 
                        onClick={() => setShowResetModal(false)}
                        className="flex-1 py-4 bg-white border border-slate-300 text-slate-600 font-black rounded-2xl hover:bg-slate-100 transition-all"
                    >
                        انصراف
                    </button>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
