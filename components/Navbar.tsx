'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState, useEffect } from 'react';
import { FiHome, FiUpload, FiBarChart2, FiFolder, FiLogIn, FiLogOut, FiUser, FiMenu, FiX, FiChevronLeft, FiChevronRight, FiSettings } from 'react-icons/fi';
import { useAuth } from '@/contexts/AuthContext';

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);

  // โหลดค่า collapsed จาก localStorage
  useEffect(() => {
    const saved = localStorage.getItem('sidebarCollapsed');
    if (saved !== null) {
      setIsSidebarCollapsed(saved === 'true');
    }
  }, []);

  // บันทึกค่า collapsed ลง localStorage
  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', String(isSidebarCollapsed));
  }, [isSidebarCollapsed]);

  const isActive = (path: string) => {
    return pathname === path;
  };

  const handleLogout = async () => {
    try {
      await logout();
      router.push('/');
      setIsMobileMenuOpen(false);
    } catch (error) {
      console.error('Logout error:', error);
    }
  };

  const closeMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const toggleSidebar = () => {
    setIsSidebarCollapsed(!isSidebarCollapsed);
  };

  // ถ้าอยู่หน้า login หรือ register ไม่แสดง navbar
  if (pathname === '/login' || pathname === '/register') {
    return null;
  }

  // ถ้าอยู่หน้าแรกและยังไม่ได้ login ก็ไม่แสดง navbar
  if (pathname === '/' && !user) {
    return null;
  }

  return (
    <>
      {/* Mobile Top Bar */}
      <div className="lg:hidden bg-blue-600 text-white shadow-lg">
        <div className="flex items-center justify-between px-4 h-16">
          <Link href="/" className="flex items-center space-x-2" onClick={closeMenu}>
            <div className="bg-white p-2 rounded-lg">
              <span className="text-2xl">📋</span>
            </div>
            <span className="text-lg font-bold">ระบบจัดเก็บเอกสาร</span>
          </Link>

          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 rounded-lg hover:bg-white/20 transition-colors"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? <FiX size={24} /> : <FiMenu size={24} />}
          </button>
        </div>

        {/* Mobile Dropdown Menu */}
        {isMobileMenuOpen && (
          <div className="border-t border-blue-500 bg-blue-600 pb-4">
            <div className="px-4 py-2 space-y-1">
              <Link
                href="/"
                onClick={closeMenu}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                  isActive('/')
                    ? 'bg-white text-blue-600 shadow-md'
                    : 'text-white hover:bg-white/20'
                }`}
              >
                <FiHome size={20} />
                <span>หน้าแรก</span>
              </Link>

              {user && (
                <>
                  <Link
                    href="/upload"
                    onClick={closeMenu}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                      isActive('/upload')
                        ? 'bg-white text-blue-600 shadow-md'
                        : 'text-white hover:bg-white/20'
                    }`}
                  >
                    <FiUpload size={20} />
                    <span>อัปโหลด</span>
                  </Link>

                  <Link
                    href="/dashboard"
                    onClick={closeMenu}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                      isActive('/dashboard')
                        ? 'bg-white text-blue-600 shadow-md'
                        : 'text-white hover:bg-white/20'
                    }`}
                  >
                    <FiBarChart2 size={20} />
                    <span>Dashboard</span>
                  </Link>

                  <Link
                    href="/documents"
                    onClick={closeMenu}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                      isActive('/documents')
                        ? 'bg-white text-blue-600 shadow-md'
                        : 'text-white hover:bg-white/20'
                    }`}
                  >
                    <FiFolder size={20} />
                    <span>เอกสาร</span>
                  </Link>

                  <Link
                    href="/settings"
                    onClick={closeMenu}
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                      isActive('/settings')
                        ? 'bg-white text-blue-600 shadow-md'
                        : 'text-white hover:bg-white/20'
                    }`}
                  >
                    <FiSettings size={20} />
                    <span>ตั้งค่า</span>
                  </Link>

                  <div className="flex items-center gap-2 px-4 py-3 bg-white/10 rounded-lg mt-2">
                    <FiUser size={18} />
                    <span className="text-sm truncate flex-1">{user.displayName || user.email}</span>
                  </div>

                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-3 px-4 py-3 bg-red-500 hover:bg-red-600 rounded-lg transition-colors mt-2"
                  >
                    <FiLogOut size={20} />
                    <span>ออกจากระบบ</span>
                  </button>
                </>
              )}

              {!user && (
                <Link
                  href="/"
                  onClick={closeMenu}
                  className="flex items-center gap-3 px-4 py-3 bg-green-500 hover:bg-green-600 rounded-lg transition-colors"
                >
                  <FiLogIn size={20} />
                  <span>เข้าสู่ระบบ</span>
                </Link>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Desktop Sidebar */}
      <aside 
        className={`hidden lg:block fixed left-0 top-0 h-screen bg-white shadow-xl border-r border-gray-200 z-40 transition-all duration-300 ${
          isSidebarCollapsed ? 'w-20' : 'w-64'
        }`}
      >
        <div className="flex flex-col h-full">
          {/* Logo Section */}
          <div className="bg-blue-600 px-4 py-5 border-b border-blue-700 relative">
            {isSidebarCollapsed ? (
              <div className="flex justify-center">
                <div className="bg-white p-2 rounded-lg">
                  <span className="text-2xl">📋</span>
                </div>
              </div>
            ) : (
              <Link href="/" className="flex items-center space-x-3 hover:opacity-90 transition-opacity">
                <div className="bg-white p-2.5 rounded-lg">
                  <span className="text-3xl">📋</span>
                </div>
                <div className="flex-1">
                  <h1 className="text-white font-bold text-lg leading-tight">
                    ระบบจัดเก็บ
                  </h1>
                  <p className="text-blue-100 text-xs">เอกสารวินัย</p>
                </div>
              </Link>
            )}

            {/* Toggle Button */}
            <button
              onClick={toggleSidebar}
              className="absolute -right-3 top-1/2 transform -translate-y-1/2 w-6 h-6 bg-blue-600 hover:bg-blue-700 text-white rounded-full flex items-center justify-center shadow-lg transition-colors border-2 border-white"
              title={isSidebarCollapsed ? 'ขยาย Sidebar' : 'ย่อ Sidebar'}
            >
              {isSidebarCollapsed ? <FiChevronRight size={14} /> : <FiChevronLeft size={14} />}
            </button>
          </div>

          {/* User Info */}
          {user && (
            <div className={`px-4 py-4 bg-gray-50 border-b border-gray-200 ${isSidebarCollapsed ? 'hidden' : 'block'}`}>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <FiUser size={20} className="text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs text-gray-500 font-medium">ผู้ใช้งาน</p>
                  <p className="text-sm font-semibold text-gray-900 truncate" title={user.displayName || user.email || undefined}>
                    {user.displayName || user.email}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* User Icon (Collapsed) */}
          {user && isSidebarCollapsed && (
            <div className="px-4 py-4 bg-gray-50 border-b border-gray-200 flex justify-center">
              <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                <FiUser size={20} className="text-blue-600" />
              </div>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="flex-1 overflow-y-auto px-3 py-4">
            <div className="space-y-1">
              <Link
                href="/"
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all font-medium ${
                  isActive('/')
                    ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                    : 'text-gray-700 hover:bg-gray-50'
                } ${isSidebarCollapsed ? 'justify-center' : ''}`}
                title={isSidebarCollapsed ? 'หน้าแรก' : ''}
              >
                <FiHome size={20} />
                {!isSidebarCollapsed && <span>หน้าแรก</span>}
              </Link>

              {user && (
                <>
                  <Link
                    href="/upload"
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all font-medium ${
                      isActive('/upload')
                        ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                        : 'text-gray-700 hover:bg-gray-50'
                    } ${isSidebarCollapsed ? 'justify-center' : ''}`}
                    title={isSidebarCollapsed ? 'อัปโหลดเอกสาร' : ''}
                  >
                    <FiUpload size={20} />
                    {!isSidebarCollapsed && <span>อัปโหลดเอกสาร</span>}
                  </Link>

                  <Link
                    href="/dashboard"
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all font-medium ${
                      isActive('/dashboard')
                        ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                        : 'text-gray-700 hover:bg-gray-50'
                    } ${isSidebarCollapsed ? 'justify-center' : ''}`}
                    title={isSidebarCollapsed ? 'Dashboard' : ''}
                  >
                    <FiBarChart2 size={20} />
                    {!isSidebarCollapsed && <span>Dashboard</span>}
                  </Link>

                  <Link
                    href="/documents"
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all font-medium ${
                      isActive('/documents')
                        ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                        : 'text-gray-700 hover:bg-gray-50'
                    } ${isSidebarCollapsed ? 'justify-center' : ''}`}
                    title={isSidebarCollapsed ? 'จัดการเอกสาร' : ''}
                  >
                    <FiFolder size={20} />
                    {!isSidebarCollapsed && <span>จัดการเอกสาร</span>}
                  </Link>

                  <Link
                    href="/settings"
                    className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all font-medium ${
                      isActive('/settings')
                        ? 'bg-blue-50 text-blue-600 border-l-4 border-blue-600'
                        : 'text-gray-700 hover:bg-gray-50'
                    } ${isSidebarCollapsed ? 'justify-center' : ''}`}
                    title={isSidebarCollapsed ? 'ตั้งค่า' : ''}
                  >
                    <FiSettings size={20} />
                    {!isSidebarCollapsed && <span>ตั้งค่า</span>}
                  </Link>
                </>
              )}
            </div>
          </nav>

          {/* Bottom Actions */}
          <div className="px-3 py-4 border-t border-gray-200 bg-gray-50">
            {user ? (
              <button
                onClick={handleLogout}
                className={`w-full flex items-center gap-2 px-4 py-3 bg-red-500 hover:bg-red-600 text-white rounded-lg transition-colors font-medium ${
                  isSidebarCollapsed ? 'justify-center' : 'justify-center'
                }`}
                title={isSidebarCollapsed ? 'ออกจากระบบ' : ''}
              >
                <FiLogOut size={20} />
                {!isSidebarCollapsed && <span>ออกจากระบบ</span>}
              </button>
            ) : (
              <Link
                href="/"
                className={`w-full flex items-center gap-2 px-4 py-3 bg-green-500 hover:bg-green-600 text-white rounded-lg transition-colors font-medium ${
                  isSidebarCollapsed ? 'justify-center' : 'justify-center'
                }`}
                title={isSidebarCollapsed ? 'เข้าสู่ระบบ' : ''}
              >
                <FiLogIn size={20} />
                {!isSidebarCollapsed && <span>เข้าสู่ระบบ</span>}
              </Link>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}