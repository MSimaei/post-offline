
import React, { useMemo } from 'react';
import { 
    Tooltip, 
    ResponsiveContainer, 
    Cell,
    PieChart,
    Pie
} from 'recharts';
import { Parcel, ParcelStatus, ParcelType } from '../types';
import { 
    Package, 
    CheckCircle2, 
    Clock, 
    AlertCircle, 
    Activity,
    ChevronLeft
} from 'lucide-react';
import { STATUS_COLORS } from '../constants';

interface DashboardProps {
  parcels: Parcel[];
}

const Dashboard: React.FC<DashboardProps> = ({ parcels }) => {
  const stats = useMemo(() => {
    const total = parcels.length;
    const delivered = parcels.filter(p => p.status === ParcelStatus.DELIVERED).length;
    const pending = parcels.filter(p => p.status === ParcelStatus.IN_PROGRESS).length;
    const failed = parcels.filter(p => p.status === ParcelStatus.FAILED).length;
    
    // مشخص کردن صریح نوع برای جلوگیری از خطای unknown در زمان رندر و استفاده از ParcelType
    const typeData: { name: string; value: number }[] = Object.values(ParcelType).map(type => ({
      name: type as string,
      value: parcels.filter(p => p.type === type).length
    })).filter(d => d.value > 0);

    const recent = [...parcels].sort((a, b) => new Date(b.sendDate).getTime() - new Date(a.sendDate).getTime()).slice(0, 5);

    return { total, delivered, pending, failed, typeData, recent };
  }, [parcels]);

  // Blue theme colors
  const COLORS = ['#1e40af', '#3b82f6', '#60a5fa', '#93c5fd', '#bfdbfe'];

  const StatCard = ({ title, value, icon: Icon, colorClass, iconColor }: any) => (
    <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-200 flex items-center gap-5 transition-transform hover:scale-[1.02]">
      <div className={`p-4 rounded-2xl ${colorClass}`}>
        <Icon size={28} className={iconColor} />
      </div>
      <div>
        <p className="text-slate-500 text-sm font-bold">{title}</p>
        <p className="text-2xl font-black text-slate-800">{value}</p>
      </div>
    </div>
  );

  if (parcels.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-slate-400 bg-white rounded-3xl border-2 border-dashed border-slate-200 shadow-sm">
        <Activity size={64} className="mb-4 opacity-20" />
        <h2 className="text-xl font-bold">داده‌ای برای نمایش وجود ندارد</h2>
        <p className="mt-2">ابتدا چند مرسوله در سیستم ثبت کنید.</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <header className="flex justify-between items-end">
        <div>
            <h1 className="text-3xl font-black text-brand-dark">پیشخوان مدیریت</h1>
            <p className="text-slate-500 mt-1 font-medium">گزارش آماری وضعیت کل سیستم</p>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
            title="کل مرسوله‌ها" 
            value={stats.total} 
            icon={Package} 
            colorClass="bg-blue-50" 
            iconColor="text-brand-light"
        />
        <StatCard 
            title="تحویل شده" 
            value={stats.delivered} 
            icon={CheckCircle2} 
            colorClass="bg-green-50" 
            iconColor="text-green-600"
        />
        <StatCard 
            title="در جریان" 
            value={stats.pending} 
            icon={Clock} 
            colorClass="bg-yellow-50" 
            iconColor="text-yellow-600"
        />
        <StatCard 
            title="ناموفق" 
            value={stats.failed} 
            icon={AlertCircle} 
            colorClass="bg-red-50" 
            iconColor="text-red-600"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200">
          <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
              <Activity size={20} className="text-brand-light" />
              توزیع بر اساس نوع مرسوله
          </h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.typeData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stats.typeData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  formatter={(value) => [`${value} عدد`, 'تعداد']}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2">
            {stats.typeData.map((d, i) => (
                <div key={d.name} className="flex items-center gap-2 text-sm text-slate-600 font-bold">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    <span>{d.name}: {d.value}</span>
                </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-200 flex flex-col">
            <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                <Clock size={20} className="text-brand-light" />
                آخرین مرسوله‌های ثبت شده
            </h3>
            <div className="flex-1 space-y-4">
                {stats.recent.map(p => (
                    <div key={p.id} className="flex items-center justify-between p-4 rounded-2xl bg-slate-50 hover:bg-brand-light/10 transition-colors group border border-transparent hover:border-brand-light/20">
                        <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center shadow-sm text-brand-dark font-bold border border-slate-100">
                                {p.type[0]}
                            </div>
                            <div>
                                <p className="font-bold text-slate-800">{p.recipientName}</p>
                                <p className="text-xs text-slate-400 font-mono">#{p.trackingNumber}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                             <span className={`text-[10px] px-2 py-1 rounded-full border ${STATUS_COLORS[p.status]} font-bold`}>
                                {p.status}
                            </span>
                            <ChevronLeft size={16} className="text-slate-300 group-hover:translate-x-[-4px] transition-transform" />
                        </div>
                    </div>
                ))}
            </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;