'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { collection, getDocs, query, orderBy, limit } from 'firebase/firestore';
import { FiFile, FiUpload, FiTrendingUp, FiCalendar, FiClock, FiUsers, FiArrowRight, FiDownload, FiEye } from 'react-icons/fi';
import { format, startOfMonth, endOfMonth, isWithinInterval, subMonths } from 'date-fns';
import { th } from 'date-fns/locale';
import ProtectedRoute from '@/components/ProtectedRoute';
import Link from 'next/link';

interface Document {
  id: string;
  receivedDate: Date;
  source: string;
  subject: string;
  complainantName: string;
  files?: any[];
  fileName?: string;
}

export default function DashboardPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    thisMonth: 0,
    lastMonth: 0,
    withFiles: 0,
    sources: {} as Record<string, number>,
    monthlyGrowth: 0
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const q = query(collection(db, 'documents'), orderBy('receivedDate', 'desc'));
      const querySnapshot = await getDocs(q);
      const docs: Document[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        docs.push({
          id: doc.id,
          receivedDate: data.receivedDate.toDate(),
          source: data.source,
          subject: data.subject || 'ไม่ระบุ',
          complainantName: data.complainantName || 'ไม่ระบุ',
          files: data.files,
          fileName: data.fileName
        });
      });

      setDocuments(docs);
      calculateStats(docs);
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (docs: Document[]) => {
    const now = new Date();
    const thisMonthStart = startOfMonth(now);
    const thisMonthEnd = endOfMonth(now);
    const lastMonthStart = startOfMonth(subMonths(now, 1));
    const lastMonthEnd = endOfMonth(subMonths(now, 1));

    const thisMonth = docs.filter(doc =>
      isWithinInterval(doc.receivedDate, { start: thisMonthStart, end: thisMonthEnd })
    ).length;

    const lastMonth = docs.filter(doc =>
      isWithinInterval(doc.receivedDate, { start: lastMonthStart, end: lastMonthEnd })
    ).length;

    const withFiles = docs.filter(doc => 
      (doc.files && doc.files.length > 0) || doc.fileName
    ).length;

    // Count by source
    const sources: Record<string, number> = {};
    docs.forEach(doc => {
      sources[doc.source] = (sources[doc.source] || 0) + 1;
    });

    // Calculate growth
    const growth = lastMonth > 0 ? ((thisMonth - lastMonth) / lastMonth) * 100 : 0;

    setStats({
      total: docs.length,
      thisMonth,
      lastMonth,
      withFiles,
      sources,
      monthlyGrowth: growth
    });
  };

  const topSources = Object.entries(stats.sources)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5);

  const recentDocs = documents.slice(0, 5);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 py-8 sm:py-12 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 sm:h-16 sm:w-16 border-4 border-blue-200 border-t-blue-600"></div>
          <p className="mt-4 text-sm sm:text-base text-gray-600">กำลังโหลดข้อมูล...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-6 lg:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        {/* Government Header with Garuda */}
        <div className="bg-white rounded-lg shadow-md border-t-4 border-blue-600 p-4 sm:p-6 mb-6">
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="text-5xl sm:text-6xl">🏛️</div>
            <div className="text-center sm:text-left flex-1">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1">
                ระบบจัดการเอกสารวินัยอิเล็กทรอนิกส์
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                หน้าแสดงภาพรวมข้อมูล • วันที่ {format(new Date(), 'd MMMM พ.ศ. yyyy', { locale: th })}
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
              <Link
                href="/upload"
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-md font-medium shadow-sm transition-colors text-sm sm:text-base"
              >
                <FiUpload size={18} />
                <span>อัปโหลดเอกสาร</span>
              </Link>
              <Link
                href="/documents"
                className="flex items-center justify-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-md font-medium shadow-sm transition-colors text-sm sm:text-base"
              >
                <FiFile size={18} />
                <span>จัดการเอกสาร</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Cards - Government Style */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-6">
          {/* Total Documents */}
          <div className="bg-white rounded-lg shadow-md border-l-4 border-blue-600 p-4 sm:p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-500 uppercase mb-2">
                  เอกสารทั้งหมด
                </p>
                <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">
                  {stats.total.toLocaleString()}
                </p>
                <p className="text-xs sm:text-sm text-gray-600 mt-2">รายการ</p>
              </div>
              <div className="p-2 sm:p-3 bg-blue-100 rounded-lg">
                <FiFile size={20} className="text-blue-600 sm:w-6 sm:h-6" />
              </div>
            </div>
          </div>

          {/* This Month */}
          <div className="bg-white rounded-lg shadow-md border-l-4 border-purple-600 p-4 sm:p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-500 uppercase mb-2">
                  เดือนปัจจุบัน
                </p>
                <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">
                  {stats.thisMonth.toLocaleString()}
                </p>
                <div className="flex items-center gap-1 mt-2">
                  {stats.monthlyGrowth > 0 ? (
                    <span className="text-xs sm:text-sm text-green-600 font-medium flex items-center gap-1">
                      <FiTrendingUp size={14} />
                      เพิ่มขึ้น {stats.monthlyGrowth.toFixed(1)}%
                    </span>
                  ) : stats.monthlyGrowth < 0 ? (
                    <span className="text-xs sm:text-sm text-red-600 font-medium">
                      ลดลง {Math.abs(stats.monthlyGrowth).toFixed(1)}%
                    </span>
                  ) : (
                    <span className="text-xs sm:text-sm text-gray-600">ไม่เปลี่ยนแปลง</span>
                  )}
                </div>
              </div>
              <div className="p-2 sm:p-3 bg-purple-100 rounded-lg">
                <FiCalendar size={20} className="text-purple-600 sm:w-6 sm:h-6" />
              </div>
            </div>
          </div>

          {/* With Files */}
          <div className="bg-white rounded-lg shadow-md border-l-4 border-green-600 p-4 sm:p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-500 uppercase mb-2">
                  มีไฟล์แนบ
                </p>
                <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">
                  {stats.withFiles.toLocaleString()}
                </p>
                <div className="mt-2 w-full">
                  <div className="flex items-center justify-between text-xs sm:text-sm text-gray-600 mb-1">
                    <span>อัตราส่วน</span>
                    <span className="font-medium">
                      {stats.total > 0 ? ((stats.withFiles / stats.total) * 100).toFixed(0) : 0}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full transition-all"
                      style={{ width: `${stats.total > 0 ? (stats.withFiles / stats.total) * 100 : 0}%` }}
                    ></div>
                  </div>
                </div>
              </div>
              <div className="p-2 sm:p-3 bg-green-100 rounded-lg">
                <FiDownload size={20} className="text-green-600 sm:w-6 sm:h-6" />
              </div>
            </div>
          </div>

          {/* Sources */}
          <div className="bg-white rounded-lg shadow-md border-l-4 border-orange-600 p-4 sm:p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs sm:text-sm font-medium text-gray-500 uppercase mb-2">
                  แหล่งที่มา
                </p>
                <p className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900">
                  {Object.keys(stats.sources).length}
                </p>
                <p className="text-xs sm:text-sm text-gray-600 mt-2">หน่วยงาน</p>
              </div>
              <div className="p-2 sm:p-3 bg-orange-100 rounded-lg">
                <FiUsers size={20} className="text-orange-600 sm:w-6 sm:h-6" />
              </div>
            </div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mb-6">
          {/* Top Sources - 2 columns on large screens */}
          <div className="lg:col-span-2 bg-white rounded-lg shadow-md p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6 pb-3 border-b-2 border-gray-200">
              <h2 className="text-lg sm:text-xl font-bold text-gray-800">
                สถิติแหล่งที่มาเอกสาร (Top 5)
              </h2>
              <Link 
                href="/documents" 
                className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
              >
                ดูรายละเอียด <FiArrowRight />
              </Link>
            </div>
            <div className="space-y-4">
              {topSources.length > 0 ? (
                topSources.map(([source, count], index) => (
                  <div key={source} className="group">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-lg flex items-center justify-center font-bold text-white text-sm sm:text-base flex-shrink-0 ${
                          index === 0 ? 'bg-yellow-500' :
                          index === 1 ? 'bg-gray-400' :
                          index === 2 ? 'bg-orange-500' :
                          'bg-blue-600'
                        }`}>
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-medium text-gray-900 truncate text-sm sm:text-base">
                              {source}
                            </span>
                            <span className="text-gray-700 font-semibold ml-2 text-sm sm:text-base whitespace-nowrap">
                              {count} รายการ
                            </span>
                          </div>
                          <div className="relative w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                            <div
                              className="absolute top-0 left-0 h-full bg-blue-600 rounded-full transition-all duration-500"
                              style={{ width: `${(count / stats.total) * 100}%` }}
                            ></div>
                          </div>
                          <div className="flex justify-between mt-1">
                            <span className="text-xs text-gray-500">
                              สัดส่วน
                            </span>
                            <span className="text-xs font-medium text-gray-700">
                              {((count / stats.total) * 100).toFixed(1)}%
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-8 sm:py-12">
                  <FiFile size={48} className="mx-auto text-gray-300 mb-3" />
                  <p className="text-gray-500 text-sm sm:text-base">ไม่มีข้อมูล</p>
                </div>
              )}
            </div>
          </div>

          {/* Quick Stats */}
          <div className="bg-white rounded-lg shadow-md p-4 sm:p-6">
            <h2 className="text-lg sm:text-xl font-bold text-gray-800 mb-4 sm:mb-6 pb-3 border-b-2 border-gray-200">
              สรุปข้อมูลรายเดือน
            </h2>
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">ค่าเฉลี่ยต่อเดือน</span>
                  <FiCalendar className="text-blue-600" size={20} />
                </div>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900">
                  {stats.total > 0 ? Math.round(stats.total / 12).toLocaleString() : 0}
                </p>
                <p className="text-xs sm:text-sm text-gray-600 mt-1">เอกสาร/เดือน</p>
              </div>

              <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">เดือนที่แล้ว</span>
                  <FiClock className="text-purple-600" size={20} />
                </div>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900">
                  {stats.lastMonth.toLocaleString()}
                </p>
                <p className="text-xs sm:text-sm text-gray-600 mt-1">รายการ</p>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">อัตราไฟล์แนบ</span>
                  <FiDownload className="text-green-600" size={20} />
                </div>
                <p className="text-2xl sm:text-3xl font-bold text-gray-900">
                  {stats.total > 0 ? ((stats.withFiles / stats.total) * 100).toFixed(1) : 0}%
                </p>
                <p className="text-xs sm:text-sm text-gray-600 mt-1">มีไฟล์แนบ</p>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Documents */}
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 sm:mb-6 pb-3 border-b-2 border-gray-200">
            <h2 className="text-lg sm:text-xl font-bold text-gray-800">
              เอกสารล่าสุด (5 รายการ)
            </h2>
            <Link 
              href="/documents" 
              className="text-sm text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
            >
              ดูทั้งหมด <FiArrowRight />
            </Link>
          </div>
          <div className="space-y-3">
            {recentDocs.length > 0 ? (
              recentDocs.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-blue-300 hover:bg-blue-50 transition-all"
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                      <FiFile size={20} className="text-blue-600 sm:w-6 sm:h-6" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-gray-900 truncate text-sm sm:text-base">
                        {doc.subject}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs sm:text-sm text-gray-600">
                        <span className="flex items-center gap-1">
                          <FiUsers size={14} />
                          <span className="truncate max-w-[150px] sm:max-w-none">
                            {doc.complainantName}
                          </span>
                        </span>
                        <span className="hidden sm:inline">•</span>
                        <span className="flex items-center gap-1">
                          <FiCalendar size={14} />
                          {format(doc.receivedDate, 'd MMM yyyy', { locale: th })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 justify-between sm:justify-end">
                    <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-md text-xs font-medium truncate max-w-[150px]">
                      {doc.source}
                    </span>
                    {((doc.files && doc.files.length > 0) || doc.fileName) && (
                      <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <FiDownload size={16} className="text-green-600" />
                      </div>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 sm:py-12">
                <FiFile size={48} className="mx-auto text-gray-300 mb-4" />
                <p className="text-gray-500 text-base sm:text-lg mb-4">ยังไม่มีเอกสารในระบบ</p>
                <Link
                  href="/upload"
                  className="inline-flex items-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-green-600 hover:bg-green-700 text-white rounded-md font-medium shadow-sm transition-colors text-sm sm:text-base"
                >
                  <FiUpload size={18} />
                  อัปโหลดเอกสารแรก
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* Government Summary Footer */}
        <div className="bg-white border-t-4 border-blue-600 rounded-lg shadow-md p-4 sm:p-6 lg:p-8">
          <div className="text-center">
            <div className="inline-block p-3 bg-blue-100 rounded-full mb-4">
              <FiFile size={32} className="text-blue-600" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-3">
              สรุปข้อมูลทั้งหมด
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">เอกสารทั้งหมด</p>
                <p className="text-2xl sm:text-3xl font-bold text-blue-600">
                  {stats.total.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 mt-1">รายการ</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">แหล่งที่มา</p>
                <p className="text-2xl sm:text-3xl font-bold text-purple-600">
                  {Object.keys(stats.sources).length}
                </p>
                <p className="text-xs text-gray-500 mt-1">หน่วยงาน</p>
              </div>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-1">เดือนปัจจุบัน</p>
                <p className="text-2xl sm:text-3xl font-bold text-green-600">
                  {stats.thisMonth.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500 mt-1">รายการ</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}