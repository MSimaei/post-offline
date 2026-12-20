
import React, { useState, useMemo } from 'react';
import { Recipient } from '../types';
import { 
  Users, 
  Search, 
  Edit2, 
  Trash2, 
  MapPin, 
  Plus, 
  Save, 
  X,
  CheckCircle2,
  UserPlus
} from 'lucide-react';

interface RecipientsPageProps {
  recipients: Recipient[];
  onUpdateRecipient: (oldName: string, updated: Recipient) => void;
  onDeleteRecipient: (name: string) => void;
  onAddRecipient: (newRecipient: Recipient) => void;
}

const RecipientsPage: React.FC<RecipientsPageProps> = ({ 
  recipients, 
  onUpdateRecipient, 
  onDeleteRecipient,
  onAddRecipient
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [editingName, setEditingName] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Recipient | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [newRecForm, setNewRecForm] = useState<Recipient>({ name: '', addresses: [''] });
  const [successMsg, setSuccessMsg] = useState('');

  const filteredRecipients = useMemo(() => {
    return recipients.filter(r => r.name.toLowerCase().includes(searchTerm.toLowerCase()));
  }, [recipients, searchTerm]);

  const startEdit = (r: Recipient) => {
    setEditingName(r.name);
    setEditForm({ ...r, addresses: [...r.addresses] });
  };

  const cancelEdit = () => {
    setEditingName(null);
    setEditForm(null);
  };

  const saveEdit = () => {
    if (editForm && editingName) {
      if (!editForm.name.trim()) return;
      const cleanAddresses = editForm.addresses.filter(a => a.trim() !== '');
      if (cleanAddresses.length === 0) {
        alert('حداقل یک نشانی باید ثبت شود.');
        return;
      }
      onUpdateRecipient(editingName, { ...editForm, addresses: cleanAddresses });
      setEditingName(null);
      setEditForm(null);
      showSuccess('تغییرات با موفقیت ذخیره شد.');
    }
  };

  const handleAddRecipient = () => {
    if (!newRecForm.name.trim()) return;
    const cleanAddresses = newRecForm.addresses.filter(a => a.trim() !== '');
    if (cleanAddresses.length === 0) return;
    
    onAddRecipient({ ...newRecForm, addresses: cleanAddresses });
    setIsAdding(false);
    setNewRecForm({ name: '', addresses: [''] });
    showSuccess('گیرنده جدید با موفقیت اضافه شد.');
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  const updateAddress = (index: number, value: string, isNew: boolean = false) => {
    if (isNew) {
      const newAddrs = [...newRecForm.addresses];
      newAddrs[index] = value;
      setNewRecForm({ ...newRecForm, addresses: newAddrs });
    } else if (editForm) {
      const newAddrs = [...editForm.addresses];
      newAddrs[index] = value;
      setEditForm({ ...editForm, addresses: newAddrs });
    }
  };

  const removeAddressField = (index: number, isNew: boolean = false) => {
    if (isNew) {
      if (newRecForm.addresses.length <= 1) return;
      setNewRecForm({ 
        ...newRecForm, 
        addresses: newRecForm.addresses.filter((_, i) => i !== index) 
      });
    } else if (editForm) {
      if (editForm.addresses.length <= 1) return;
      setEditForm({ 
        ...editForm, 
        addresses: editForm.addresses.filter((_, i) => i !== index) 
      });
    }
  };

  const addAddressField = (isNew: boolean = false) => {
    if (isNew) {
      setNewRecForm({ ...newRecForm, addresses: [...newRecForm.addresses, ''] });
    } else if (editForm) {
      setEditForm({ ...editForm, addresses: [...editForm.addresses, ''] });
    }
  };

  const handleDelete = (name: string) => {
    if (window.confirm(`آیا از حذف کامل سوابق گیرنده «${name}» اطمینان دارید؟`)) {
        onDeleteRecipient(name);
        showSuccess(`گیرنده ${name} حذف شد.`);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 text-right pb-20">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-brand-dark">مدیریت گیرندگان</h1>
          <p className="text-slate-500 mt-1 font-medium">مشاهده و ویرایش سوابق گیرندگان و نشانی‌های آن‌ها</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white font-black rounded-2xl hover:bg-green-700 transition-all shadow-lg shadow-green-600/20 active:scale-95"
        >
          <UserPlus size={20} />
          افزودن گیرنده جدید
        </button>
      </header>

      {successMsg && (
        <div className="p-4 bg-green-100 border border-green-200 text-green-800 rounded-2xl flex items-center gap-3 animate-bounce shadow-sm">
          <CheckCircle2 size={20} />
          <span className="font-bold">{successMsg}</span>
        </div>
      )}

      <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex flex-col md:flex-row items-center gap-6">
        <div className="relative flex-1 w-full">
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full p-4 pr-12 bg-slate-50 border border-slate-300 rounded-2xl focus:ring-2 focus:ring-brand-light outline-none transition-all text-slate-900 font-bold"
            placeholder="جستجوی نام گیرنده..."
          />
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
        </div>
        <div className="bg-brand-light/10 px-6 py-4 rounded-2xl border border-brand-light/20 flex items-center gap-4 text-brand-dark font-black min-w-[200px] justify-center">
          <Users size={20} />
          <span>تعداد کل: {recipients.length} گیرنده</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRecipients.map(r => {
          const isEditing = editingName === r.name;
          
          return (
            <div 
              key={r.name} 
              className={`bg-white rounded-3xl border transition-all overflow-hidden flex flex-col ${
                isEditing ? 'border-brand-light shadow-xl scale-[1.02] ring-2 ring-brand-light/20 z-10' : 'border-slate-200 shadow-sm hover:border-brand-light/50'
              }`}
            >
              <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center relative min-h-[70px]">
                {/* 1. نام در سمت راست (اولین در RTL) */}
                <div className="flex-1 text-right">
                  {isEditing ? (
                    <div className="space-y-1 px-2">
                      <label className="text-[10px] font-black text-slate-400">نام گیرنده</label>
                      <input 
                        autoFocus
                        value={editForm?.name}
                        onChange={(e) => setEditForm(prev => prev ? ({ ...prev, name: e.target.value }) : null)}
                        className="w-full p-2 text-sm border border-slate-300 rounded-lg text-slate-900 font-bold bg-white focus:ring-2 focus:ring-brand-light outline-none"
                      />
                    </div>
                  ) : (
                    <h3 className="font-black text-slate-900 text-xl pr-2">{r.name}</h3>
                  )}
                </div>

                {/* 2. دکمه‌ها در سمت چپ (دومین در RTL) */}
                {!isEditing && (
                  <div className="flex gap-2 pl-2">
                    {/* دکمه ویرایش (اول در کد گروه = نزدیکتر به نام) */}
                    <button 
                      onClick={() => startEdit(r)}
                      className="p-2.5 bg-slate-100 text-slate-500 hover:bg-brand-light hover:text-white rounded-xl transition-all shadow-sm"
                      title="ویرایش"
                    >
                      <Edit2 size={20} />
                    </button>
                    {/* دکمه حذف (دوم در کد گروه = لبه سمت چپ) */}
                    <button 
                      onClick={(e) => { e.stopPropagation(); handleDelete(r.name); }}
                      className="p-2.5 bg-red-50 text-red-500 hover:bg-red-500 hover:text-white rounded-xl transition-all shadow-sm group relative"
                      title="حذف کامل گیرنده"
                    >
                      <Trash2 size={20} />
                    </button>
                  </div>
                )}
              </div>

              <div className="p-6 flex-1 space-y-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-black text-slate-400 uppercase">نشانی‌های ثبت شده</span>
                  {isEditing && (
                    <button 
                      onClick={() => addAddressField()}
                      className="text-[10px] font-black text-white bg-brand-light px-2 py-1 rounded-md flex items-center gap-1 hover:bg-brand-hover transition-all"
                    >
                      <Plus size={12} />
                      افزودن نشانی
                    </button>
                  )}
                </div>
                
                <div className="space-y-3 max-h-[180px] overflow-y-auto pr-2 custom-scrollbar">
                  {(isEditing ? editForm?.addresses : r.addresses)?.map((addr, idx) => (
                    <div key={idx} className="group flex items-start gap-2 animate-in slide-in-from-right-2">
                      <MapPin size={16} className={`mt-1 flex-shrink-0 ${isEditing ? 'text-brand-light' : 'text-slate-300'}`} />
                      {isEditing ? (
                        <div className="flex-1 flex gap-1">
                          <textarea 
                            value={addr}
                            onChange={(e) => updateAddress(idx, e.target.value)}
                            className="flex-1 p-2 text-xs border border-slate-200 rounded-lg text-slate-800 font-bold bg-white min-h-[60px] resize-none focus:ring-1 focus:ring-brand-light outline-none shadow-inner"
                            placeholder="نشانی را وارد کنید..."
                          />
                          {(editForm?.addresses.length || 0) > 1 && (
                            <button 
                              onClick={() => removeAddressField(idx)}
                              className="text-slate-300 hover:text-red-500 p-1 self-center"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="flex-1 flex items-center justify-between gap-4">
                            <p className="text-sm text-slate-600 leading-relaxed font-bold">{addr}</p>
                            <span className="text-[10px] bg-slate-100 text-slate-400 px-1.5 py-0.5 rounded-md font-mono">{idx + 1}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {isEditing && (
                <div className="p-4 bg-brand-light/5 border-t border-brand-light/10 flex gap-2">
                  <button 
                    onClick={saveEdit}
                    className="flex-1 py-2.5 bg-brand-light text-white rounded-xl font-black text-sm flex items-center justify-center gap-2 hover:bg-brand-hover shadow-lg shadow-brand-light/20 transition-all"
                  >
                    <Save size={18} />
                    ذخیره تغییرات
                  </button>
                  <button 
                    onClick={cancelEdit}
                    className="flex-1 py-2.5 bg-slate-200 text-slate-600 rounded-xl font-black text-sm flex items-center justify-center gap-2 hover:bg-slate-300 transition-all"
                  >
                    <X size={18} />
                    انصراف
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {filteredRecipients.length === 0 && !isAdding && (
          <div className="col-span-full py-20 bg-white rounded-3xl border-2 border-dashed border-slate-200 text-center text-slate-400">
            <Users size={64} className="mx-auto mb-3 opacity-10" />
            <p className="font-black text-lg">گیرنده‌ای با این مشخصات یافت نشد.</p>
          </div>
        )}
      </div>

      {isAdding && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-brand-dark/40 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95">
            <div className="p-6 bg-brand-dark text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <UserPlus size={24} className="text-brand-light" />
                <h2 className="text-xl font-black">تعریف گیرنده جدید</h2>
              </div>
              <button onClick={() => setIsAdding(false)} className="p-2 hover:bg-white/10 rounded-xl transition-all">
                <X size={24} />
              </button>
            </div>
            
            <div className="p-8 space-y-6">
              <div className="space-y-2 text-right">
                <label className="text-sm font-black text-slate-700 pr-1">نام کامل گیرنده</label>
                <input 
                  autoFocus
                  value={newRecForm.name}
                  onChange={(e) => setNewRecForm({ ...newRecForm, name: e.target.value })}
                  className="w-full p-4 bg-slate-50 border border-slate-300 rounded-2xl focus:ring-2 focus:ring-brand-light outline-none font-bold text-slate-900"
                  placeholder="مثال: جناب آقای هاشمی"
                />
              </div>

              <div className="space-y-4 text-right">
                <div className="flex justify-between items-center px-1">
                  <label className="text-sm font-black text-slate-700">لیست نشانی‌ها</label>
                  <button 
                    onClick={() => addAddressField(true)}
                    className="text-xs font-black text-brand-light hover:text-brand-dark flex items-center gap-1 transition-colors"
                  >
                    <Plus size={14} />
                    افزودن نشانی دیگر
                  </button>
                </div>
                <div className="space-y-3 max-h-[220px] overflow-y-auto pr-2 custom-scrollbar">
                  {newRecForm.addresses.map((addr, idx) => (
                    <div key={idx} className="flex gap-2 animate-in slide-in-from-left-2">
                      <textarea 
                        value={addr}
                        onChange={(e) => updateAddress(idx, e.target.value, true)}
                        className="flex-1 p-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-light outline-none font-bold text-slate-800 min-h-[70px] resize-none"
                        placeholder={`نشانی شماره ${idx + 1}...`}
                      />
                      {newRecForm.addresses.length > 1 && (
                        <button 
                          onClick={() => removeAddressField(idx, true)}
                          className="text-slate-300 hover:text-red-500 p-2"
                        >
                          <Trash2 size={20} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-4">
              <button 
                onClick={handleAddRecipient}
                disabled={!newRecForm.name.trim() || newRecForm.addresses.every(a => !a.trim())}
                className="flex-1 py-4 bg-green-600 hover:bg-green-700 disabled:bg-slate-300 text-white font-black rounded-2xl shadow-lg transition-all active:scale-95"
              >
                ذخیره و ایجاد گیرنده
              </button>
              <button 
                onClick={() => setIsAdding(false)}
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

export default RecipientsPage;
