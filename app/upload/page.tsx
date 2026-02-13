'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { db } from '@/lib/firebase';
import { supabase } from '@/lib/supabase';
import { collection, addDoc, updateDoc, Timestamp } from 'firebase/firestore';
import { FiUpload, FiFile, FiCheckCircle, FiX, FiChevronDown } from 'react-icons/fi';
import ProtectedRoute from '@/components/ProtectedRoute';

interface FileData {
  fileName: string;
  fileUrl: string;
  filePath: string;
}

interface FileUploadItem {
  file: File;
  customName: string;
}

export default function UploadPage() {
  const router = useRouter();
  const [formData, setFormData] = useState({
    complainantName: '',
    subject: '',
    source: '',
    receivedDate: new Date().toISOString().slice(0, 16),
    notes: ''
  });
  const [files, setFiles] = useState<FileUploadItem[]>([]);
  const [uploading, setUploading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const thaiMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 80 }, (_, i) => currentYear + 25 - i);
  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  const policeStations = [
    "ส.ภ.เมืองตรัง",
    "ส.ภ.กันตัง",
    "ส.ภ.ห้วยยอด",
    "ส.ภ.ย่านตาขาว",
    "ส.ภ.ปะเหลียน",
    "ส.ภ.สิเกา",
    "ส.ภ.วังวิเศษ",
    "ส.ภ.นาโยง",
    "ส.ภ.รัษฏา",
    "ส.ภ.หาดสำราญ",
    "ส.ภ.บ้านในควน",
    "ส.ภ.เขาวิเศษ",
    "ภ.9 เลขหนังสือที่"
  ];

  const handleMultipleFileUpload = async (docId: string): Promise<FileData[]> => {
    if (files.length === 0) return [];

    const uploadPromises = files.map(async (item) => {
      const file = item.file;
      const fileExtension = file.name.split('.').pop();
      const safeFileName = `${Date.now()}_${Math.random().toString(36).substring(7)}.${fileExtension}`;
      const filePath = `documents/${docId}/${safeFileName}`;

      const { error } = await supabase.storage
        .from('documents')
        .upload(filePath, file);

      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from('documents')
        .getPublicUrl(filePath);

      return {
        fileName: item.customName,
        fileUrl: urlData.publicUrl,
        filePath
      };
    });

    return await Promise.all(uploadPromises);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(file => ({
        file,
        customName: file.name
      }));
      setFiles(prev => [...prev, ...newFiles]);
    }
  };

  const handleFileNameChange = (index: number, newName: string) => {
    setFiles(prev => {
      const newFiles = [...prev];
      newFiles[index].customName = newName;
      return newFiles;
    });
  };

  const removeFile = (index: number) => {
    setFiles(prev => prev.filter((_, i) => i !== index));
  };

  const updateDate = (field: 'd' | 'm' | 'y', value: number) => {
    const [datePart, timePart] = formData.receivedDate.split('T');
    const [yStr, mStr, dStr] = datePart.split('-');
    
    let y = parseInt(yStr);
    let m = parseInt(mStr) - 1;
    let d = parseInt(dStr);

    if (field === 'y') y = value;
    if (field === 'm') m = value;
    if (field === 'd') d = value;

    // Validate days in month
    const daysInMonth = new Date(y, m + 1, 0).getDate();
    if (d > daysInMonth) d = daysInMonth;

    const newDateStr = `${y}-${(m + 1).toString().padStart(2, '0')}-${d.toString().padStart(2, '0')}`;
    setFormData({ ...formData, receivedDate: `${newDateStr}T${timePart}` });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploading(true);
    setSuccess(false);

    try {
      const docData = {
        complainantName: formData.complainantName,
        subject: formData.subject,
        source: formData.source,
        receivedDate: Timestamp.fromDate(new Date(formData.receivedDate)),
        notes: formData.notes,
        fileCount: files.length
      };

      const docRef = await addDoc(collection(db, 'documents'), docData);

      if (files.length > 0) {
        const filesData = await handleMultipleFileUpload(docRef.id);
        
        await updateDoc(docRef, {
          files: filesData,
          fileCount: filesData.length
        });
      }

      setSuccess(true);
      
      setFormData({
        complainantName: '',
        subject: '',
        source: '',
        receivedDate: new Date().toISOString().slice(0, 16),
        notes: ''
      });
      setFiles([]);

      setTimeout(() => {
        router.push('/documents');
      }, 2000);
    } catch (error) {
      console.error('Error:', error);
      alert('เกิดข้อผิดพลาด: ' + error);
    } finally {
      setUploading(false);
    }
  };

  const formatThaiDateTime = (isoString: string) => {
    const date = new Date(isoString);
    const thaiDate = date.toLocaleDateString('th-TH', {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
    const thaiTime = date.toLocaleTimeString('th-TH', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    });
    return `${thaiDate} เวลา ${thaiTime} น.`;
  };

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-6 lg:py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Government Header */}
        <div className="bg-white rounded-lg shadow-md border-t-4 border-green-600 p-4 sm:p-6 mb-6">
          <div className="flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
            <div className="w-14 h-14 sm:w-16 sm:h-16 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
              <FiUpload size={28} className="text-green-600 sm:w-8 sm:h-8" />
            </div>
            <div className="text-center sm:text-left flex-1">
              <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1">
                แบบฟอร์มบันทึกเอกสารใหม่
              </h1>
              <p className="text-sm sm:text-base text-gray-600">
                กรุณากรอกข้อมูลให้ครบถ้วนและแนบไฟล์เอกสาร (สามารถเลือกได้หลายไฟล์)
              </p>
            </div>
          </div>
        </div>

        {/* Success Message */}
        {success && (
          <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-4 sm:p-6 mb-6 shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 rounded-full flex items-center justify-center flex-shrink-0">
                <FiCheckCircle size={24} className="text-green-600 sm:w-7 sm:h-7" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-base sm:text-lg font-bold text-green-800 mb-1">
                  บันทึกข้อมูลสำเร็จ
                </h3>
                <p className="text-sm sm:text-base text-green-700">
                  ระบบกำลังนำท่านไปยังหน้าจัดการเอกสาร...
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Form */}
        <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 lg:p-8">
          <form onSubmit={handleSubmit} className="space-y-5 sm:space-y-6">
            {/* Section 1: ข้อมูลผู้ร้อง */}
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-800 mb-4 pb-2 border-b-2 border-blue-200">
                ส่วนที่ 1: ข้อมูลผู้ร้อง
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    ชื่อผู้ร้อง <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.complainantName}
                    onChange={(e) => setFormData({ ...formData, complainantName: e.target.value })}
                    className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                    placeholder="กรอกชื่อ-นามสกุล"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    มาจาก <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={formData.source}
                      onChange={(e) => {
                        setFormData({ ...formData, source: e.target.value });
                        setShowSuggestions(true);
                      }}
                      onFocus={() => setShowSuggestions(true)}
                      onBlur={() => setTimeout(() => setShowSuggestions(false), 200)}
                      className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900 pr-10"
                      placeholder="เลือกหรือพิมพ์ชื่อหน่วยงาน"
                      autoComplete="off"
                    />
                    <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none text-gray-400">
                      <FiChevronDown size={20} />
                    </div>
                    
                    {showSuggestions && (
                      <div className="absolute z-10 w-full mt-1 bg-white border-2 border-gray-300 rounded-md shadow-lg max-h-60 overflow-auto">
                        {policeStations.filter(s => s.toLowerCase().includes(formData.source.toLowerCase())).length > 0 ? (
                          policeStations
                            .filter(s => s.toLowerCase().includes(formData.source.toLowerCase()))
                            .map((station) => (
                              <div
                                key={station}
                                className="px-4 py-2.5 hover:bg-blue-50 cursor-pointer text-sm text-gray-700 transition-colors border-b border-gray-100 last:border-0"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  setFormData({ ...formData, source: station });
                                  setShowSuggestions(false);
                                }}
                              >
                                {station}
                              </div>
                            ))
                        ) : (
                          <div className="px-4 py-2.5 text-sm text-gray-500 bg-gray-50">
                            ไม่พบในรายการ - ใช้: "{formData.source}"
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Section 2: ข้อมูลเอกสาร */}
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-800 mb-4 pb-2 border-b-2 border-blue-200">
                ส่วนที่ 2: ข้อมูลเอกสาร
              </h2>
              <div className="space-y-4 sm:space-y-5">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    เรื่อง <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                    placeholder="ระบุหัวข้อหรือเรื่องของเอกสาร"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      วันที่รับเรื่อง <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      <select
                        value={parseInt(formData.receivedDate.split('T')[0].split('-')[2])}
                        onChange={(e) => updateDate('d', parseInt(e.target.value))}
                        className="w-full px-2 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                      >
                        {days.map(d => (
                          <option key={d} value={d}>{d}</option>
                        ))}
                      </select>
                      
                      <select
                        value={parseInt(formData.receivedDate.split('T')[0].split('-')[1]) - 1}
                        onChange={(e) => updateDate('m', parseInt(e.target.value))}
                        className="w-full px-2 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                      >
                        {thaiMonths.map((m, i) => (
                          <option key={i} value={i}>{m}</option>
                        ))}
                      </select>

                      <select
                        value={parseInt(formData.receivedDate.split('T')[0].split('-')[0])}
                        onChange={(e) => updateDate('y', parseInt(e.target.value))}
                        className="w-full px-2 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                      >
                        {years.map(y => (
                          <option key={y} value={y}>{y + 543}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      เวลา <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        required
                        value={formData.receivedDate.slice(11, 13)}
                        onChange={(e) => {
                          const date = formData.receivedDate.slice(0, 10);
                          const minute = formData.receivedDate.slice(14, 16);
                          setFormData({ ...formData, receivedDate: `${date}T${e.target.value}:${minute}` });
                        }}
                        className="w-full px-2 sm:px-3 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                      >
                        <option value="">ชม.</option>
                        {Array.from({ length: 24 }, (_, i) => {
                          const hour = i.toString().padStart(2, '0');
                          return <option key={hour} value={hour}>{hour}</option>;
                        })}
                      </select>
                      <select
                        required
                        value={formData.receivedDate.slice(14, 16)}
                        onChange={(e) => {
                          const date = formData.receivedDate.slice(0, 10);
                          const hour = formData.receivedDate.slice(11, 13);
                          setFormData({ ...formData, receivedDate: `${date}T${hour}:${e.target.value}` });
                        }}
                        className="w-full px-2 sm:px-3 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                      >
                        <option value="">นาที</option>
                        {Array.from({ length: 60 }, (_, i) => {
                          const minute = i.toString().padStart(2, '0');
                          return <option key={minute} value={minute}>{minute}</option>;
                        })}
                      </select>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">
                      เลือกชั่วโมง (00-23) และนาที (00-59)
                    </p>
                  </div>
                </div>

                {formData.receivedDate && formData.receivedDate.slice(11, 13) && formData.receivedDate.slice(14, 16) && (
                  <div className="bg-green-50 border-2 border-green-200 rounded-md p-3 sm:p-4">
                    <label className="block text-xs sm:text-sm font-semibold text-gray-700 mb-2">
                      📅 วันที่และเวลาที่จะบันทึก
                    </label>
                    <p className="text-sm sm:text-base font-bold text-gray-900">
                      {formatThaiDateTime(formData.receivedDate)}
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    หมายเหตุ
                  </label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={4}
                    className="w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900 resize-none"
                    placeholder="ระบุรายละเอียดเพิ่มเติม (ถ้ามี)"
                  />
                </div>
              </div>
            </div>

            {/* Section 3: ไฟล์แนบ */}
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-800 mb-4 pb-2 border-b-2 border-blue-200">
                ส่วนที่ 3: ไฟล์แนบเอกสาร
              </h2>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  แนบไฟล์ ({files.length} ไฟล์)
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-md p-6 sm:p-8 text-center hover:border-blue-500 hover:bg-blue-50 transition-all cursor-pointer">
                  <input
                    type="file"
                    multiple
                    onChange={handleFileChange}
                    className="hidden"
                    id="file-upload"
                    accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                  />
                  <label htmlFor="file-upload" className="cursor-pointer block">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto bg-blue-100 rounded-full flex items-center justify-center mb-3">
                      <FiFile size={32} className="text-blue-600 sm:w-10 sm:h-10" />
                    </div>
                    <p className="text-sm sm:text-base text-gray-700 font-medium mb-2">
                      คลิกเพื่อเลือกไฟล์
                    </p>
                    <p className="text-xs sm:text-sm text-gray-500">
                      รองรับ PDF, Word, Excel, รูปภาพ (JPG, PNG)
                    </p>
                    <p className="text-xs text-gray-400 mt-1">
                      เลือกได้หลายไฟล์พร้อมกัน
                    </p>
                  </label>
                </div>

                {files.length > 0 && (
                  <div className="mt-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-semibold text-gray-700">
                        ไฟล์ที่เลือก ({files.length} ไฟล์)
                      </p>
                      <button
                        type="button"
                        onClick={() => setFiles([])}
                        className="text-xs text-red-600 hover:text-red-700 font-medium"
                      >
                        ลบทั้งหมด
                      </button>
                    </div>
                    {files.map((file, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 bg-blue-50 border border-blue-200 rounded-md p-3"
                      >
                        <div className="w-10 h-10 bg-blue-100 rounded-md flex items-center justify-center flex-shrink-0">
                          <FiFile className="text-blue-600" size={20} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <input
                            type="text"
                            value={file.customName}
                            onChange={(e) => handleFileNameChange(index, e.target.value)}
                            className="w-full text-sm font-medium text-gray-700 bg-transparent border-b border-blue-300 focus:border-blue-500 focus:outline-none px-1 py-1"
                            placeholder="ตั้งชื่อไฟล์..."
                          />
                          <div className="text-xs text-gray-500 mt-1 truncate">
                            ไฟล์ต้นฉบับ: {file.file.name} • {(file.file.size / 1024).toFixed(1)} KB
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFile(index)}
                          className="w-8 h-8 flex items-center justify-center text-red-500 hover:text-red-700 hover:bg-red-100 rounded-md transition-all flex-shrink-0"
                          title="ลบไฟล์"
                        >
                          <FiX size={20} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Submit Section */}
            <div className="pt-4 border-t-2 border-gray-200">
              <button
                type="submit"
                disabled={uploading}
                className="w-full bg-green-600 hover:bg-green-700 text-white py-3 sm:py-4 rounded-md font-semibold text-sm sm:text-base shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <>
                    <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                    <span>กำลังบันทึกข้อมูล{files.length > 0 && ` (${files.length} ไฟล์)`}...</span>
                  </>
                ) : (
                  <>
                    <FiUpload size={20} />
                    <span>บันทึกเอกสารเข้าระบบ</span>
                  </>
                )}
              </button>
              <p className="text-xs sm:text-sm text-gray-500 text-center mt-3">
                กรุณาตรวจสอบความถูกต้องของข้อมูลก่อนบันทึก
              </p>
            </div>
          </form>
        </div>

        {/* Info Box */}
        <div className="bg-blue-50 border-l-4 border-blue-600 rounded-md p-4 sm:p-5 mt-6">
          <div className="flex gap-3">
            <div className="text-blue-600 flex-shrink-0">
              <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
              </svg>
            </div>
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-blue-900 mb-1">
                คำแนะนำ
              </h3>
              <ul className="text-xs sm:text-sm text-blue-800 space-y-1">
                <li>• กรุณากรอกข้อมูลที่มีเครื่องหมาย <span className="text-red-600">*</span> ให้ครบถ้วน</li>
                <li>• ไฟล์แนบควรมีขนาดไม่เกิน 10 MB ต่อไฟล์</li>
                <li>• สามารถแก้ไขชื่อไฟล์ได้หลังจากเลือกไฟล์</li>
                <li>• ระบบจะบันทึกวันที่และเวลาตามที่ท่านเลือกไว้</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}