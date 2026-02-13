'use client';

import { Inter } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import { AuthProvider } from "@/contexts/AuthContext";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";

const inter = Inter({ subsets: ["latin"] });

function LayoutContent({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const pathname = usePathname();
  const { user } = useAuth();

  // ตรวจสอบว่าควรแสดง Navbar หรือไม่
  const shouldShowNavbar = () => {
    if (pathname === '/login' || pathname === '/register') return false;
    if (pathname === '/' && !user) return false;
    return true;
  };

  useEffect(() => {
    // โหลดค่า collapsed จาก localStorage
    const saved = localStorage.getItem('sidebarCollapsed');
    if (saved !== null) {
      setSidebarCollapsed(saved === 'true');
    }

    // ฟังการเปลี่ยนแปลงจาก localStorage
    const handleStorageChange = () => {
      const saved = localStorage.getItem('sidebarCollapsed');
      if (saved !== null) {
        setSidebarCollapsed(saved === 'true');
      }
    };

    window.addEventListener('storage', handleStorageChange);
    
    // ตรวจสอบการเปลี่ยนแปลงทุก 100ms (สำหรับการเปลี่ยนแปลงใน tab เดียวกัน)
    const interval = setInterval(() => {
      const saved = localStorage.getItem('sidebarCollapsed');
      if (saved !== null && (saved === 'true') !== sidebarCollapsed) {
        setSidebarCollapsed(saved === 'true');
      }
    }, 100);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      clearInterval(interval);
    };
  }, [sidebarCollapsed]);

  return (
    <>
      <Navbar />
      {/* ปรับ margin-left ตามสถานะ Sidebar และแสดง Navbar หรือไม่ */}
      <main className={`min-h-screen bg-gray-50 transition-all duration-300 ${
        shouldShowNavbar() 
          ? (sidebarCollapsed ? 'lg:ml-20' : 'lg:ml-64')
          : ''
      }`}>
        {children}
      </main>
    </>
  );
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th">
      <body className={inter.className}>
        <AuthProvider>
          <LayoutContent>
            {children}
          </LayoutContent>
        </AuthProvider>
      </body>
    </html>
  );
}