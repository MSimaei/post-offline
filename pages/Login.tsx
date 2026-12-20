
import React, { useState } from 'react';
import { UserRole } from '../types';
import { Package, Lock, User, Loader2 } from 'lucide-react';

interface LoginProps {
  onLogin: (username: string, role: UserRole) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
        const response = await fetch('/api/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });
        const data = await response.json();

        if (data.success) {
            onLogin(data.user.username, data.user.role as UserRole);
        } else {
            setError(data.message || 'نام کاربری یا رمز عبور اشتباه است.');
        }
    } catch (err) {
        setError('خطا در برقراری ارتباط با سرور.');
    } finally {
        setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-brand-dark p-4">
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-500">
        <div className="p-10">
          <div className="flex flex-col items-center mb-10">
            <div className="bg-brand-light p-4 rounded-2xl shadow-lg mb-4 text-white">
              <Package className="w-10 h-10" />
            </div>
            <h1 className="text-2xl font-bold text-slate-800">سامانه مرسولات</h1>
            <p className="text-slate-500 mt-2 text-center font-medium">مدیریت هوشمند توزیع پستی</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">نام کاربری</label>
              <div className="relative">
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-4 pr-12 py-3 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-light outline-none transition-all text-slate-900 font-bold"
                  placeholder="نام کاربری خود را وارد کنید..."
                  required
                />
                <User className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-700 mb-2">رمز عبور</label>
              <div className="relative">
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-4 pr-12 py-3 bg-slate-50 border border-slate-300 rounded-xl focus:ring-2 focus:ring-brand-light outline-none transition-all text-slate-900 font-bold"
                  placeholder="********"
                  required
                />
                <Lock className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              </div>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-100 text-red-600 text-sm rounded-lg font-bold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-4 bg-brand-light hover:bg-brand-hover text-white font-bold rounded-xl shadow-lg shadow-brand-light/20 transition-all transform active:scale-[0.98] flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {isSubmitting ? <Loader2 className="animate-spin" size={20} /> : 'ورود به سیستم'}
            </button>
          </form>
        </div>
        <div className="bg-slate-50 p-6 text-center border-t border-slate-100">
           <p className="text-xs text-slate-400">© ۱۴۰۳ سامانه هوشمند مدیریت مرسولات</p>
        </div>
      </div>
    </div>
  );
};

export default Login;
