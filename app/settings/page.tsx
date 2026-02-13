'use client';

import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { updatePassword, updateProfile, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { FiLock, FiEye, FiEyeOff, FiCheck, FiX, FiSettings, FiUser, FiEdit2 } from 'react-icons/fi';
import ProtectedRoute from '@/components/ProtectedRoute';

export default function SettingsPage() {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [displayName, setDisplayName] = useState('');
  const [editingName, setEditingName] = useState(false);
  const [savingName, setSavingName] = useState(false);
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    new: false,
    confirm: false
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [nameSuccess, setNameSuccess] = useState('');
  const [nameError, setNameError] = useState('');

  // โหลดชื่อผู้ใช้เมื่อ component mount
  useEffect(() => {
    if (user?.displayName) {
      setDisplayName(user.displayName);
    }
  }, [user]);

  // ฟังก์ชันบันทึกชื่อผู้ใช้
  const handleSaveDisplayName = async () => {
    setNameError('');
    setNameSuccess('');
    
    if (!displayName.trim()) {
      setNameError('กรุณากรอกชื่อ');
      return;
    }

    setSavingName(true);

    try {
      if (!user) throw new Error('ไม่พบข้อมูลผู้ใช้');

      await updateProfile(user, {
        displayName: displayName.trim()
      });

      setNameSuccess('บันทึกชื่อสำเร็จ!');
      setEditingName(false);
      
      // ซ่อนข้อความสำเร็จหลัง 3 วินาที
      setTimeout(() => setNameSuccess(''), 3000);
    } catch (error: any) {
      console.error('Error updating name:', error);
      setNameError('เกิดข้อผิดพลาด: ' + (error.message || 'กรุณาลองใหม่อีกครั้ง'));
    } finally {
      setSavingName(false);
    }
  };

  // ตรวจสอบความแข็งแรงของรหัสผ่าน
  const getPasswordStrength = (password: string) => {
    if (password.length === 0) return { strength: 0, text: '', color: '' };
    if (password.length < 6) return { strength: 1, text: 'อ่อนแอมาก', color: 'bg-red-500' };
    
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.length >= 12) strength++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) strength++;
    if (/[0-9]/.test(password)) strength++;
    if (/[^a-zA-Z0-9]/.test(password)) strength++;

    if (strength <= 1) return { strength: 25, text: 'อ่อนแอ', color: 'bg-red-500' };
    if (strength <= 2) return { strength: 50, text: 'ปานกลาง', color: 'bg-yellow-500' };
    if (strength <= 3) return { strength: 75, text: 'ดี', color: 'bg-blue-500' };
    return { strength: 100, text: 'แข็งแรงมาก', color: 'bg-green-500' };
  };

  const passwordStrength = getPasswordStrength(formData.newPassword);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // ตรวจสอบข้อมูล
    if (formData.newPassword.length < 6) {
      setError('รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร');
      return;
    }

    if (formData.newPassword !== formData.confirmPassword) {
      setError('รหัสผ่านใหม่และยืนยันรหัสผ่านไม่ตรงกัน');
      return;
    }

    if (formData.currentPassword === formData.newPassword) {
      setError('รหัสผ่านใหม่ต้องไม่เหมือนกับรหัสผ่านเดิม');
      return;
    }

    setLoading(true);

    try {
      if (!user) throw new Error('ไม่พบข้อมูลผู้ใช้');

      // ยืนยันตัวตนด้วยรหัสผ่านเดิม
      const credential = EmailAuthProvider.credential(
        user.email!,
        formData.currentPassword
      );
      
      await reauthenticateWithCredential(user, credential);

      // เปลี่ยนรหัสผ่าน
      await updatePassword(user, formData.newPassword);

      setSuccess('เปลี่ยนรหัสผ่านสำเร็จ!');
      setFormData({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });

      // ซ่อนข้อความสำเร็จหลัง 5 วินาที
      setTimeout(() => setSuccess(''), 5000);
    } catch (error: any) {
      console.error('Error changing password:', error);
      
      if (error.code === 'auth/wrong-password') {
        setError('รหัสผ่านเดิมไม่ถูกต้อง');
      } else if (error.code === 'auth/too-many-requests') {
        setError('คุณพยายามเปลี่ยนรหัสผ่านบ่อยเกินไป กรุณาลองใหม่ในภายหลัง');
      } else if (error.code === 'auth/weak-password') {
        setError('รหัสผ่านใหม่อ่อนแอเกินไป กรุณาใช้รหัสผ่านที่แข็งแรงกว่านี้');
      } else {
        setError('เกิดข้อผิดพลาด: ' + (error.message || 'กรุณาลองใหม่อีกครั้ง'));
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-6 lg:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md border-t-4 border-blue-600 p-4 sm:p-6 mb-6">
          <div className="flex items-center gap-3 sm:gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
              <FiSettings size={28} className="text-blue-600 sm:w-8 sm:h-8" />
            </div>
            <div className="flex-1">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1">
                ตั้งค่าบัญชีผู้ใช้
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                จัดการข้อมูลและความปลอดภัยของบัญชี
              </p>
            </div>
          </div>
        </div>

        {/* User Info Card */}
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6">
          <h2 className="text-base sm:text-lg font-bold text-gray-800 mb-4 pb-2 border-b-2 border-gray-200">
            ข้อมูลผู้ใช้งาน
          </h2>
          
          {/* Success Message for Name */}
          {nameSuccess && (
            <div className="mb-4 bg-green-50 border-l-4 border-green-500 rounded-md p-3">
              <div className="flex items-center gap-2">
                <FiCheck size={18} className="text-green-600" />
                <p className="text-sm text-green-800 font-medium">{nameSuccess}</p>
              </div>
            </div>
          )}

          {/* Error Message for Name */}
          {nameError && (
            <div className="mb-4 bg-red-50 border-l-4 border-red-500 rounded-md p-3">
              <div className="flex items-center gap-2">
                <FiX size={18} className="text-red-600" />
                <p className="text-sm text-red-800 font-medium">{nameError}</p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            {/* Display Name Section */}
            <div className="bg-purple-50 border-l-4 border-purple-600 rounded-md p-4">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <FiUser size={20} className="text-purple-600" />
                  <p className="text-sm font-semibold text-gray-700">ชื่อที่แสดง</p>
                </div>
                {!editingName && (
                  <button
                    onClick={() => setEditingName(true)}
                    className="flex items-center gap-1 text-sm text-purple-600 hover:text-purple-700 font-medium"
                  >
                    <FiEdit2 size={16} />
                    <span>แก้ไข</span>
                  </button>
                )}
              </div>
              
              {editingName ? (
                <div className="space-y-3">
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="กรอกชื่อของคุณ"
                    className="w-full px-3 py-2 text-sm border-2 border-purple-300 rounded-md focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all text-gray-900"
                    disabled={savingName}
                  />
                  <div className="flex gap-2">
                    <button
                      onClick={handleSaveDisplayName}
                      disabled={savingName}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-md font-medium text-sm transition-colors disabled:opacity-50"
                    >
                      {savingName ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                          <span>กำลังบันทึก...</span>
                        </>
                      ) : (
                        <>
                          <FiCheck size={16} />
                          <span>บันทึก</span>
                        </>
                      )}
                    </button>
                    <button
                      onClick={() => {
                        setEditingName(false);
                        setDisplayName(user?.displayName || '');
                        setNameError('');
                      }}
                      disabled={savingName}
                      className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-md font-medium text-sm transition-colors disabled:opacity-50"
                    >
                      ยกเลิก
                    </button>
                  </div>
                </div>
              ) : (
                <p className="text-base font-bold text-gray-900">
                  {displayName || user?.email || 'ยังไม่ได้ตั้งชื่อ'}
                </p>
              )}
            </div>

            {/* Email Section */}
            <div className="bg-blue-50 border-l-4 border-blue-600 rounded-md p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <FiLock size={20} className="text-blue-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-medium text-gray-600 mb-1">อีเมลที่ใช้งาน</p>
                  <p className="text-sm sm:text-base font-bold text-gray-900 truncate">
                    {user?.email}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Change Password Form */}
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 lg:p-8">
          <h2 className="text-base sm:text-lg font-bold text-gray-800 mb-4 pb-2 border-b-2 border-blue-200">
            เปลี่ยนรหัสผ่าน
          </h2>

          {/* Success Message */}
          {success && (
            <div className="mb-6 bg-green-50 border-l-4 border-green-500 rounded-md p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <FiCheck size={20} className="text-green-600" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-green-800">สำเร็จ!</h3>
                  <p className="text-xs sm:text-sm text-green-700 mt-1">{success}</p>
                </div>
              </div>
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-6 bg-red-50 border-l-4 border-red-500 rounded-md p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                  <FiX size={20} className="text-red-600" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-red-800">เกิดข้อผิดพลาด</h3>
                  <p className="text-xs sm:text-sm text-red-700 mt-1">{error}</p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
            {/* Current Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                รหัสผ่านปัจจุบัน <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <FiLock size={20} />
                </div>
                <input
                  type={showPasswords.current ? 'text' : 'password'}
                  required
                  value={formData.currentPassword}
                  onChange={(e) => setFormData({ ...formData, currentPassword: e.target.value })}
                  className="w-full pl-10 sm:pl-12 pr-12 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                  placeholder="กรอกรหัสผ่านเดิม"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                  className="absolute right-3 sm:right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPasswords.current ? <FiEyeOff size={20} /> : <FiEye size={20} />}
                </button>
              </div>
            </div>

            {/* New Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                รหัสผ่านใหม่ <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <FiLock size={20} />
                </div>
                <input
                  type={showPasswords.new ? 'text' : 'password'}
                  required
                  value={formData.newPassword}
                  onChange={(e) => setFormData({ ...formData, newPassword: e.target.value })}
                  className="w-full pl-10 sm:pl-12 pr-12 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                  placeholder="กรอกรหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                  className="absolute right-3 sm:right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPasswords.new ? <FiEyeOff size={20} /> : <FiEye size={20} />}
                </button>
              </div>

              {/* Password Strength Indicator */}
              {formData.newPassword && (
                <div className="mt-3">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs sm:text-sm text-gray-600">ความแข็งแรงของรหัสผ่าน:</span>
                    <span className={`text-xs sm:text-sm font-semibold ${
                      passwordStrength.strength === 100 ? 'text-green-600' :
                      passwordStrength.strength >= 75 ? 'text-blue-600' :
                      passwordStrength.strength >= 50 ? 'text-yellow-600' :
                      'text-red-600'
                    }`}>
                      {passwordStrength.text}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all duration-300 ${passwordStrength.color}`}
                      style={{ width: `${passwordStrength.strength}%` }}
                    ></div>
                  </div>
                  <ul className="mt-3 space-y-1 text-xs sm:text-sm text-gray-600">
                    <li className={formData.newPassword.length >= 8 ? 'text-green-600' : ''}>
                      ✓ อย่างน้อย 8 ตัวอักษร
                    </li>
                    <li className={/[a-z]/.test(formData.newPassword) && /[A-Z]/.test(formData.newPassword) ? 'text-green-600' : ''}>
                      ✓ มีทั้งตัวพิมพ์เล็กและตัวพิมพ์ใหญ่
                    </li>
                    <li className={/[0-9]/.test(formData.newPassword) ? 'text-green-600' : ''}>
                      ✓ มีตัวเลข
                    </li>
                    <li className={/[^a-zA-Z0-9]/.test(formData.newPassword) ? 'text-green-600' : ''}>
                      ✓ มีอักขระพิเศษ (!@#$%^&*)
                    </li>
                  </ul>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                ยืนยันรหัสผ่านใหม่ <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <div className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <FiLock size={20} />
                </div>
                <input
                  type={showPasswords.confirm ? 'text' : 'password'}
                  required
                  value={formData.confirmPassword}
                  onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                  className="w-full pl-10 sm:pl-12 pr-12 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                  placeholder="กรอกรหัสผ่านใหม่อีกครั้ง"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                  className="absolute right-3 sm:right-4 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPasswords.confirm ? <FiEyeOff size={20} /> : <FiEye size={20} />}
                </button>
              </div>

              {/* Password Match Indicator */}
              {formData.confirmPassword && (
                <div className={`mt-2 text-xs sm:text-sm ${
                  formData.newPassword === formData.confirmPassword ? 'text-green-600' : 'text-red-600'
                }`}>
                  {formData.newPassword === formData.confirmPassword ? (
                    <div className="flex items-center gap-1">
                      <FiCheck size={16} />
                      <span>รหัสผ่านตรงกัน</span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <FiX size={16} />
                      <span>รหัสผ่านไม่ตรงกัน</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Submit Button */}
            <div className="pt-4 border-t-2 border-gray-200">
              <button
                type="submit"
                disabled={loading || !formData.currentPassword || !formData.newPassword || !formData.confirmPassword}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 sm:py-4 rounded-md font-semibold text-sm sm:text-base shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {loading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    <span>กำลังเปลี่ยนรหัสผ่าน...</span>
                  </>
                ) : (
                  <>
                    <FiLock size={20} />
                    <span>เปลี่ยนรหัสผ่าน</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Security Tips */}
        <div className="bg-yellow-50 border-l-4 border-yellow-600 rounded-md p-4 sm:p-5 mt-6">
          <div className="flex gap-3">
            <div className="text-yellow-600 flex-shrink-0">
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-yellow-900 mb-2">
                คำแนะนำด้านความปลอดภัย
              </h3>
              <ul className="text-xs sm:text-sm text-yellow-800 space-y-1">
                <li>• ใช้รหัสผ่านที่แข็งแรงและไม่ซ้ำกับเว็บไซต์อื่น</li>
                <li>• ไม่ควรแชร์รหัสผ่านให้ผู้อื่น</li>
                <li>• เปลี่ยนรหัสผ่านเป็นประจำทุก 3-6 เดือน</li>
                <li>• หลีกเลี่ยงการใช้ข้อมูลส่วนตัวเป็นรหัสผ่าน</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}