'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { FiMail, FiLock, FiLogIn, FiEye, FiEyeOff, FiUpload, FiBarChart2, FiFolder, FiSettings, FiFileText, FiTrendingUp, FiClock, FiUsers } from 'react-icons/fi';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

export default function HomePage() {
  const { user, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState({
    total: 0,
    thisMonth: 0,
    recentDocs: [] as any[]
  });

  // โหลดสถิติเมื่อ user login แล้ว
  useEffect(() => {
    if (user) {
      loadStats();
    }
  }, [user]);

  const loadStats = async () => {
    try {
      const q = query(collection(db, 'documents'), orderBy('receivedDate', 'desc'), limit(3));
      const querySnapshot = await getDocs(q);
      const docs: any[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        docs.push({
          id: doc.id,
          subject: data.subject,
          receivedDate: data.receivedDate.toDate(),
          source: data.source
        });
      });

      // นับจำนวนเอกสาร
      const allDocsQuery = query(collection(db, 'documents'));
      const allDocs = await getDocs(allDocsQuery);
      const total = allDocs.size;

      // นับเอกสารเดือนนี้
      const now = new Date();
      const thisMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
      let thisMonth = 0;
      allDocs.forEach((doc) => {
        const data = doc.data();
        const docDate = data.receivedDate.toDate();
        if (docDate >= thisMonthStart) {
          thisMonth++;
        }
      });

      setStats({ total, thisMonth, recentDocs: docs });
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await login(email, password);
    } catch (error: any) {
      console.error('Login error:', error);
      
      if (error.code === 'auth/invalid-credential' || error.code === 'auth/wrong-password') {
        setError('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
      } else if (error.code === 'auth/user-not-found') {
        setError('ไม่พบผู้ใช้งานนี้ในระบบ');
      } else if (error.code === 'auth/invalid-email') {
        setError('รูปแบบอีเมลไม่ถูกต้อง');
      } else if (error.code === 'auth/too-many-requests') {
        setError('คุณพยายามเข้าสู่ระบบบ่อยเกินไป กรุณารอสักครู่');
      } else {
        setError('เกิดข้อผิดพลาด: ' + (error.message || 'กรุณาลองใหม่อีกครั้ง'));
      }
    } finally {
      setLoading(false);
    }
  };

  // ถ้ายัง loading user
  if (user === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">กำลังโหลด...</p>
        </div>
      </div>
    );
  }

  // ถ้ายังไม่ login ให้แสดงหน้า Login
  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center py-6 sm:py-12 px-4 sm:px-6 lg:px-8 bg-gray-50">
        <div className="max-w-md w-full">
          {/* Header */}
          <div className="text-center mb-6 sm:mb-8">
            <div className="inline-block bg-blue-600 p-4 sm:p-5 rounded-full mb-4 shadow-lg">
              <span className="text-4xl sm:text-5xl">📋</span>
            </div>
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-800 mb-2 px-2">
              ระบบจัดเก็บเอกสารวินัย
            </h1>
            <p className="text-sm sm:text-base text-gray-600 px-2">
              เข้าสู่ระบบเพื่อจัดการเอกสารของคุณ
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="bg-red-50 border-l-4 border-red-500 rounded-md p-3 sm:p-4 mb-4 sm:mb-6">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-red-500 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                </svg>
                <p className="text-red-800 text-xs sm:text-sm font-medium">{error}</p>
              </div>
            </div>
          )}

          {/* Login Form */}
          <div className="bg-white rounded-lg shadow-md border-t-4 border-blue-600 p-6 sm:p-8">
            <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-6 text-center">
              เข้าสู่ระบบ
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  อีเมล <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                    <FiMail size={20} />
                  </div>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-10 sm:pl-12 pr-3 sm:pr-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                    placeholder="your@email.com"
                    disabled={loading}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  รหัสผ่าน <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                    <FiLock size={20} />
                  </div>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 sm:pl-12 pr-12 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                    placeholder="••••••••"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 sm:right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    {showPassword ? <FiEyeOff size={20} /> : <FiEye size={20} />}
                  </button>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 sm:py-4 rounded-md font-semibold text-sm sm:text-base shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                      <span>กำลังเข้าสู่ระบบ...</span>
                    </>
                  ) : (
                    <>
                      <FiLogIn size={20} />
                      <span>เข้าสู่ระบบ</span>
                    </>
                  )}
                </button>
              </div>
            </form>

            <div className="mt-6 pt-6 border-t border-gray-200">
              <p className="text-center text-sm sm:text-base text-gray-600">
                ยังไม่มีบัญชี?{' '}
                <Link href="/register" className="text-blue-600 font-semibold hover:text-blue-700 hover:underline transition-colors">
                  สมัครสมาชิกที่นี่
                </Link>
              </p>
            </div>
          </div>

          <div className="bg-blue-50 border-l-4 border-blue-600 rounded-md p-4 sm:p-5 mt-6">
            <div className="flex gap-3">
              <div className="text-blue-600 flex-shrink-0">
                <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-semibold text-blue-900 mb-1">
                  ข้อมูลสำหรับผู้ใช้งาน
                </h3>
                <ul className="text-xs sm:text-sm text-blue-800 space-y-1">
                  <li>• ใช้อีเมลที่ลงทะเบียนไว้กับระบบ</li>
                  <li>• ติดต่อผู้ดูแลระบบหากลืมรหัสผ่าน</li>
                  <li>• ห้ามแชร์รหัสผ่านให้ผู้อื่น</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ถ้า login แล้ว ให้แสดงหน้า Home ที่สวยงาม
  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-6 lg:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Welcome Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-lg shadow-lg p-6 sm:p-8 lg:p-10 mb-6 sm:mb-8 text-white">
          <div className="flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="text-center lg:text-left">
              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-2">
                ยินดีต้อนรับสู่ระบบจัดเก็บเอกสารวินัย
              </h1>
              <p className="text-blue-100 text-sm sm:text-base lg:text-lg">
                จัดการเอกสารของคุณได้อย่างมีประสิทธิภาพ • {format(new Date(), 'd MMMM yyyy', { locale: th })}
              </p>
            </div>
            <div className="flex-shrink-0">
              <div className="bg-white/20 backdrop-blur-sm rounded-lg p-4 sm:p-6">
                <div className="text-center">
                  <p className="text-blue-100 text-xs sm:text-sm mb-1">ผู้ใช้งาน</p>
                  <p className="text-white font-bold text-sm sm:text-base truncate max-w-[200px]">
                    {user.displayName || user.email}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6 mb-6 sm:mb-8">
          <div className="bg-white rounded-lg shadow-md border-l-4 border-blue-600 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500 mb-1">เอกสารทั้งหมด</p>
                <p className="text-3xl sm:text-4xl font-bold text-gray-900">{stats.total}</p>
                <p className="text-xs text-gray-600 mt-1">รายการ</p>
              </div>
              <div className="p-3 bg-blue-100 rounded-lg">
                <FiFileText size={32} className="text-blue-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md border-l-4 border-purple-600 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500 mb-1">เดือนนี้</p>
                <p className="text-3xl sm:text-4xl font-bold text-gray-900">{stats.thisMonth}</p>
                <p className="text-xs text-gray-600 mt-1">เอกสารใหม่</p>
              </div>
              <div className="p-3 bg-purple-100 rounded-lg">
                <FiTrendingUp size={32} className="text-purple-600" />
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-md border-l-4 border-green-600 p-6 hover:shadow-lg transition-shadow sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500 mb-1">สถานะระบบ</p>
                <p className="text-xl sm:text-2xl font-bold text-green-600">ออนไลน์</p>
                <p className="text-xs text-gray-600 mt-1">ทำงานปกติ</p>
              </div>
              <div className="p-3 bg-green-100 rounded-lg">
                <FiClock size={32} className="text-green-600" />
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-6 sm:mb-8">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-4 sm:mb-6">
            เมนูด่วน
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Link
              href="/upload"
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transform hover:-translate-y-1 transition-all border-t-4 border-green-600 group"
            >
              <div className="flex flex-col items-center text-center">
                <div className="p-4 bg-green-100 rounded-full mb-4 group-hover:bg-green-200 transition-colors">
                  <FiUpload size={32} className="text-green-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2 text-lg">อัปโหลดเอกสาร</h3>
                <p className="text-sm text-gray-600">เพิ่มเอกสารใหม่เข้าระบบ</p>
              </div>
            </Link>

            <Link
              href="/dashboard"
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transform hover:-translate-y-1 transition-all border-t-4 border-blue-600 group"
            >
              <div className="flex flex-col items-center text-center">
                <div className="p-4 bg-blue-100 rounded-full mb-4 group-hover:bg-blue-200 transition-colors">
                  <FiBarChart2 size={32} className="text-blue-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2 text-lg">Dashboard</h3>
                <p className="text-sm text-gray-600">ดูภาพรวมและสถิติ</p>
              </div>
            </Link>

            <Link
              href="/documents"
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transform hover:-translate-y-1 transition-all border-t-4 border-purple-600 group"
            >
              <div className="flex flex-col items-center text-center">
                <div className="p-4 bg-purple-100 rounded-full mb-4 group-hover:bg-purple-200 transition-colors">
                  <FiFolder size={32} className="text-purple-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2 text-lg">จัดการเอกสาร</h3>
                <p className="text-sm text-gray-600">ค้นหาและแก้ไขเอกสาร</p>
              </div>
            </Link>

            <Link
              href="/settings"
              className="bg-white rounded-lg shadow-md p-6 hover:shadow-xl transform hover:-translate-y-1 transition-all border-t-4 border-orange-600 group"
            >
              <div className="flex flex-col items-center text-center">
                <div className="p-4 bg-orange-100 rounded-full mb-4 group-hover:bg-orange-200 transition-colors">
                  <FiSettings size={32} className="text-orange-600" />
                </div>
                <h3 className="font-bold text-gray-900 mb-2 text-lg">ตั้งค่า</h3>
                <p className="text-sm text-gray-600">จัดการบัญชีผู้ใช้</p>
              </div>
            </Link>
          </div>
        </div>

        {/* Recent Documents */}
        {stats.recentDocs.length > 0 && (
          <div className="bg-white rounded-lg shadow-md p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800">
                เอกสารล่าสุด
              </h2>
              <Link href="/documents" className="text-sm text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1">
                ดูทั้งหมด →
              </Link>
            </div>
            <div className="space-y-3">
              {stats.recentDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all"
                >
                  <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                    <FiFileText size={24} className="text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 truncate">
                      {doc.subject}
                    </h3>
                    <div className="flex items-center gap-2 mt-1 text-sm text-gray-600">
                      <span className="truncate">{doc.source}</span>
                      <span>•</span>
                      <span>{format(doc.receivedDate, 'd MMM yyyy', { locale: th })}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}