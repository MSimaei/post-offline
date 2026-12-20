
import React, { useState, useEffect, useCallback } from 'react';
import { HashRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { 
  LayoutDashboard, 
  PlusCircle, 
  ClipboardList, 
  RefreshCcw, 
  LogOut, 
  User as UserIcon,
  ShieldCheck,
  Package,
  Users,
  Loader2,
  Wifi,
  Settings as SettingsIcon,
  AlertTriangle
} from 'lucide-react';
import { UserRole, AuthState, Parcel, Recipient, ParcelTypeItem, UserAccount } from './types';
import { 
    getAuth, saveAuth, clearAuth, 
    fetchParcels, saveParcelApi, 
    fetchRecipients, saveRecipientApi, deleteRecipientApi,
    fetchParcelTypesApi, deleteParcelTypeApi, saveParcelTypeApi,
    fetchUsersApi, deleteUserApi, saveUserApi
} from './utils/storage';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import RegisterParcel from './pages/RegisterParcel';
import UpdateStatus from './pages/UpdateStatus';
import Reports from './pages/Reports';
import RecipientsPage from './pages/Recipients';
import Settings from './pages/Settings';

const Layout: React.FC<{ children: React.ReactNode; auth: AuthState; onLogout: () => void }> = ({ children, auth, onLogout }) => {
  const location = useLocation();

  const menuItems = [
    { path: '/dashboard', label: 'داشبورد', icon: LayoutDashboard, roles: [UserRole.ADMIN] },
    { path: '/register', label: 'ثبت مرسوله', icon: PlusCircle, roles: [UserRole.ADMIN, UserRole.USER] },
    { path: '/update', label: 'به‌روزرسانی وضعیت', icon: RefreshCcw, roles: [UserRole.ADMIN, UserRole.USER] },
    { path: '/recipients', label: 'مدیریت گیرندگان', icon: Users, roles: [UserRole.ADMIN] },
    { path: '/reports', label: 'گزارش‌ها', icon: ClipboardList, roles: [UserRole.ADMIN] },
    { path: '/settings', label: 'تنظیمات سیستم', icon: SettingsIcon, roles: [UserRole.ADMIN] },
  ];

  const filteredMenu = menuItems.filter(item => item.roles.includes(auth.role!));

  return (
    <div className="flex h-screen bg-slate-100 overflow-hidden">
      <aside className="w-64 bg-brand-dark text-white flex flex-col shadow-xl">
        <div className="p-6 flex items-center gap-3 border-b border-white/10">
          <div className="bg-brand-light p-2 rounded-lg shadow-inner">
             <Package className="w-6 h-6 text-white" />
          </div>
          <span className="font-bold text-lg tracking-tight">سامانه مرسولات</span>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar">
          {filteredMenu.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center gap-3 p-3 rounded-xl transition-all ${
                location.pathname === item.path 
                ? 'bg-brand-light shadow-md text-white font-bold' 
                : 'hover:bg-white/10 text-slate-100'
              }`}
            >
              <item.icon size={20} />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10 bg-black/10">
          <div className="flex items-center gap-2 mb-3 px-2 text-[10px] text-green-400 font-bold">
            <Wifi size={12} />
            متصل به دیتابیس مرکزی
          </div>
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-brand-light flex items-center justify-center text-white">
              {auth.role === UserRole.ADMIN ? <ShieldCheck size={24} /> : <UserIcon size={24} />}
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="text-sm font-semibold truncate">{auth.username}</span>
              <span className="text-xs text-brand-light opacity-90">
                {auth.role === UserRole.ADMIN ? 'مدیر سیستم' : 'کاربر اپراتور'}
              </span>
            </div>
          </div>
          <button 
            onClick={onLogout}
            className="w-full flex items-center justify-center gap-2 p-2 rounded-lg bg-red-500/10 text-red-200 hover:bg-red-500 hover:text-white transition-all text-sm font-bold"
          >
            <LogOut size={18} />
            <span>خروج از حساب</span>
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-8 custom-scrollbar">
        <div className="max-w-7xl mx-auto">
          {children}
        </div>
      </main>
    </div>
  );
};

const App: React.FC = () => {
  const [auth, setAuth] = useState<AuthState>(getAuth());
  const [parcels, setParcels] = useState<Parcel[]>([]);
  const [recipients, setRecipients] = useState<Recipient[]>([]);
  const [parcelTypes, setParcelTypes] = useState<ParcelTypeItem[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [pData, rData, tData, uData] = await Promise.all([
        fetchParcels(), 
        fetchRecipients(),
        fetchParcelTypesApi(),
        auth.role === UserRole.ADMIN ? fetchUsersApi() : Promise.resolve([])
      ]);
      setParcels(pData);
      setRecipients(rData);
      setParcelTypes(tData);
      setUsers(uData);
    } catch (err) {
      console.error("Error fetching data:", err);
      setError("خطا در بارگذاری اطلاعات از سرور مرکزی.");
    } finally {
      setIsLoading(false);
    }
  }, [auth.role]);

  useEffect(() => {
    if (auth.isLoggedIn) {
      loadData();
    } else {
      setIsLoading(false);
    }
  }, [auth.isLoggedIn, loadData]);

  const handleLogin = (username: string, role: UserRole) => {
    const newAuth = { isLoggedIn: true, username, role };
    setAuth(newAuth);
    saveAuth(newAuth);
  };

  const handleLogout = () => {
    clearAuth();
    setAuth({ isLoggedIn: false, username: null, role: null });
    setError(null);
  };

  const addParcel = async (parcel: Parcel, originalAddress?: string) => {
    await saveParcelApi(parcel);
    const existingIdx = recipients.findIndex(r => r.name === parcel.recipientName);
    if (existingIdx > -1) {
      const recipient = { ...recipients[existingIdx] };
      if (originalAddress && recipient.addresses.includes(originalAddress)) {
        const addrIdx = recipient.addresses.indexOf(originalAddress);
        recipient.addresses[addrIdx] = parcel.address;
      } else if (!recipient.addresses.includes(parcel.address)) {
        recipient.addresses.push(parcel.address);
      }
      await saveRecipientApi(recipient);
    } else {
      await saveRecipientApi({ name: parcel.recipientName, addresses: [parcel.address] });
    }
    await loadData();
  };

  const updateParcel = async (updatedParcel: Parcel) => {
    await saveParcelApi(updatedParcel);
    await loadData();
  };

  const deleteAddress = async (recipientName: string, address: string) => {
    const r = recipients.find(rec => rec.name === recipientName);
    if (r && r.addresses.length > 1) {
        const updatedRecipient = { ...r, addresses: r.addresses.filter(a => a !== address) };
        await saveRecipientApi(updatedRecipient);
        await loadData();
    }
  };

  const updateRecipient = async (oldName: string, updatedRecipient: Recipient) => {
    if (oldName !== updatedRecipient.name) {
        await deleteRecipientApi(oldName);
        const relatedParcels = parcels.filter(p => p.recipientName === oldName);
        for (const p of relatedParcels) {
            await saveParcelApi({ ...p, recipientName: updatedRecipient.name });
        }
    }
    await saveRecipientApi(updatedRecipient);
    await loadData();
  };

  const deleteRecipient = async (name: string) => {
    await deleteRecipientApi(name);
    await loadData();
  };

  const addRecipient = async (newRecipient: Recipient) => {
    await saveRecipientApi(newRecipient);
    await loadData();
  };

  const handleSaveUser = async (user: UserAccount) => {
    await saveUserApi(user);
    await loadData();
  };

  const handleDeleteUser = async (username: string) => {
    await deleteUserApi(username);
    await loadData();
  };

  const handleSaveParcelType = async (name: string) => {
    await saveParcelTypeApi(name);
    await loadData();
  };

  const handleDeleteParcelType = async (id: number) => {
    await deleteParcelTypeApi(id);
    await loadData();
  };

  if (isLoading && auth.isLoggedIn) {
    return (
        <div className="h-screen flex flex-col items-center justify-center bg-slate-50 gap-4">
            <Loader2 className="animate-spin text-brand-light" size={48} />
            <p className="font-black text-brand-dark">در حال اتصال به پایگاه داده مرکزی...</p>
            <button 
                onClick={handleLogout}
                className="mt-4 text-xs text-slate-400 hover:text-red-500 underline"
            >
                انصراف و خروج
            </button>
        </div>
    );
  }

  if (error && auth.isLoggedIn) {
      return (
          <div className="h-screen flex flex-col items-center justify-center bg-slate-50 gap-6 p-4 text-center">
              <div className="bg-red-100 p-6 rounded-full text-red-600">
                <AlertTriangle size={48} />
              </div>
              <div className="space-y-2">
                <h2 className="text-xl font-black text-slate-800">{error}</h2>
                <p className="text-slate-500">لطفاً از روشن بودن سیستم سرور و اتصال شبکه مطمئن شوید.</p>
              </div>
              <div className="flex gap-4">
                <button 
                    onClick={loadData}
                    className="px-8 py-3 bg-brand-light text-white font-bold rounded-2xl shadow-lg hover:bg-brand-hover transition-all"
                >
                    تلاش مجدد
                </button>
                <button 
                    onClick={handleLogout}
                    className="px-8 py-3 bg-white border border-slate-200 text-slate-600 font-bold rounded-2xl hover:bg-slate-50 transition-all"
                >
                    خروج از حساب
                </button>
              </div>
          </div>
      );
  }

  return (
    <HashRouter>
      <Routes>
        <Route 
          path="/login" 
          element={!auth.isLoggedIn ? <Login onLogin={handleLogin} /> : <Navigate to={auth.role === UserRole.ADMIN ? "/dashboard" : "/register"} />} 
        />
        
        <Route path="/*" element={
          auth.isLoggedIn ? (
            <Layout auth={auth} onLogout={handleLogout}>
              <Routes>
                <Route path="dashboard" element={
                  auth.role === UserRole.ADMIN ? <Dashboard parcels={parcels} /> : <Navigate to="/register" />
                } />
                <Route path="register" element={
                  <RegisterParcel 
                    recipients={recipients} 
                    onAddParcel={addParcel} 
                    onDeleteAddress={deleteAddress}
                    parcelTypes={parcelTypes}
                  />
                } />
                <Route path="update" element={
                  <UpdateStatus parcels={parcels} onUpdateParcel={updateParcel} />
                } />
                <Route path="recipients" element={
                  auth.role === UserRole.ADMIN ? 
                  <RecipientsPage 
                    recipients={recipients} 
                    onUpdateRecipient={updateRecipient} 
                    onDeleteRecipient={deleteRecipient}
                    onAddRecipient={addRecipient}
                  /> : <Navigate to="/register" />
                } />
                <Route path="reports" element={
                  auth.role === UserRole.ADMIN ? <Reports parcels={parcels} onUpdateParcel={updateParcel} recipients={recipients} parcelTypes={parcelTypes} /> : <Navigate to="/register" />
                } />
                <Route path="settings" element={
                  auth.role === UserRole.ADMIN ? 
                  <Settings 
                    users={users} 
                    parcelTypes={parcelTypes} 
                    onSaveUser={handleSaveUser}
                    onDeleteUser={handleDeleteUser}
                    onSaveParcelType={handleSaveParcelType}
                    onDeleteParcelType={handleDeleteParcelType}
                  /> : <Navigate to="/register" />
                } />
                <Route path="" element={<Navigate to={auth.role === UserRole.ADMIN ? "/dashboard" : "/register"} />} />
                <Route path="*" element={<Navigate to={auth.role === UserRole.ADMIN ? "/dashboard" : "/register"} />} />
              </Routes>
            </Layout>
          ) : <Navigate to="/login" />
        } />
      </Routes>
    </HashRouter>
  );
};

export default App;
