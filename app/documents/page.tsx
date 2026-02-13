'use client';

import { useState, useEffect } from 'react';
import { db } from '@/lib/firebase';
import { supabase } from '@/lib/supabase';
import { 
  collection, 
  getDocs, 
  deleteDoc, 
  doc, 
  updateDoc,
  query,
  orderBy,
  Timestamp
} from 'firebase/firestore';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';
import { FiDownload, FiTrash2, FiEdit2, FiFile, FiSearch, FiX, FiSave, FiArrowUp, FiArrowDown } from 'react-icons/fi';
import ProtectedRoute from '@/components/ProtectedRoute';

interface FileData {
  fileName: string;
  fileUrl: string;
  filePath: string;
}

interface Document {
  id: string;
  complainantName: string;
  subject: string;
  source: string;
  receivedDate: Date;
  notes: string;
  fileName?: string;
  fileUrl?: string;
  filePath?: string;
  files?: FileData[];
  fileCount?: number;
}

interface NewFileItem {
  file: File;
  customName: string;
}

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
  const [selectedSource, setSelectedSource] = useState('all');
  const [editingDoc, setEditingDoc] = useState<Document | null>(null);
  const [editForm, setEditForm] = useState({
    complainantName: '',
    subject: '',
    source: '',
    receivedDate: '',
    notes: ''
  });
  const [saving, setSaving] = useState(false);
  const [newFiles, setNewFiles] = useState<NewFileItem[]>([]);
  const [deletedFiles, setDeletedFiles] = useState<FileData[]>([]);
  const [viewingDoc, setViewingDoc] = useState<Document | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<Document | null>(null);
  const [confirmSave, setConfirmSave] = useState(false);

  const thaiMonths = [
    'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
    'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'
  ];
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 80 }, (_, i) => currentYear + 25 - i);
  const days = Array.from({ length: 31 }, (_, i) => i + 1);

  useEffect(() => {
    loadDocuments();
  }, [sortOrder]);

  const loadDocuments = async () => {
    try {
      const q = query(collection(db, 'documents'), orderBy('receivedDate', sortOrder));
      const querySnapshot = await getDocs(q);
      const docs: Document[] = [];
      
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        docs.push({
          id: doc.id,
          complainantName: data.complainantName,
          subject: data.subject,
          source: data.source,
          receivedDate: data.receivedDate.toDate(),
          notes: data.notes,
          fileName: data.fileName,
          fileUrl: data.fileUrl,
          filePath: data.filePath,
          files: data.files || [],
          fileCount: data.fileCount || 0
        });
      });
      
      setDocuments(docs);
    } catch (error) {
      console.error('Error loading documents:', error);
      alert('เกิดข้อผิดพลาดในการโหลดข้อมูล');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (doc: Document) => {
    let files: FileData[] = [];
    if (doc.files && doc.files.length > 0) {
      files = [...doc.files];
    } else if (doc.fileName && doc.fileUrl && doc.filePath) {
      files = [{
        fileName: doc.fileName,
        fileUrl: doc.fileUrl,
        filePath: doc.filePath
      }];
    }

    setEditingDoc({
      ...doc,
      files: files
    });
    setEditForm({
      complainantName: doc.complainantName,
      subject: doc.subject,
      source: doc.source,
      receivedDate: format(doc.receivedDate, "yyyy-MM-dd'T'HH:mm"),
      notes: doc.notes
    });
    setNewFiles([]);
    setDeletedFiles([]);
  };

  const handleRenameExistingFile = (index: number, newName: string) => {
    if (!editingDoc || !editingDoc.files) return;
    
    const updatedFiles = [...editingDoc.files];
    updatedFiles[index] = {
      ...updatedFiles[index],
      fileName: newName
    };
    
    setEditingDoc({
      ...editingDoc,
      files: updatedFiles
    });
  };

  const handleDeleteFile = (file: FileData) => {
    setDeletedFiles(prev => [...prev, file]);
  };

  const updateEditDate = (field: 'd' | 'm' | 'y', value: number) => {
    const [datePart, timePart] = editForm.receivedDate.split('T');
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
    setEditForm({ ...editForm, receivedDate: `${newDateStr}T${timePart}` });
  };

  const handleAddNewFiles = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      const files = Array.from(e.target.files).map(file => ({
        file,
        customName: file.name
      }));
      setNewFiles(prev => [...prev, ...files]);
    }
  };

  const handleNewFileNameChange = (index: number, newName: string) => {
    setNewFiles(prev => {
      const updated = [...prev];
      updated[index].customName = newName;
      return updated;
    });
  };

  const handleRemoveNewFile = (index: number) => {
    setNewFiles(prev => prev.filter((_, i) => i !== index));
  };

  const uploadNewFiles = async (docId: string): Promise<FileData[]> => {
    if (newFiles.length === 0) return [];

    const uploadPromises = newFiles.map(async (item) => {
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

  const handleSaveEdit = async () => {
    if (!editingDoc) return;
    
    setConfirmSave(false);
    const currentDoc = editingDoc;
    setSaving(true);

    try {
      const docRef = doc(db, 'documents', currentDoc.id);
      
      if (deletedFiles.length > 0) {
        const deleteFilePaths = deletedFiles.map(f => f.filePath);
        await supabase.storage.from('documents').remove(deleteFilePaths);
      }

      const uploadedNewFiles = await uploadNewFiles(currentDoc.id);

      let remainingFiles: FileData[] = [];
      
      if (currentDoc.files && currentDoc.files.length > 0) {
        remainingFiles = currentDoc.files.filter(
          f => !deletedFiles.some(df => df.filePath === f.filePath)
        );
      } 
      else if (currentDoc.fileName && currentDoc.fileUrl && currentDoc.filePath) {
        const wasDeleted = deletedFiles.some(df => df.filePath === currentDoc.filePath);
        if (!wasDeleted) {  
          remainingFiles = [{
            fileName: currentDoc.fileName,
            fileUrl: currentDoc.fileUrl,
            filePath: currentDoc.filePath
          }];
        }
      }

      const allFiles = [...remainingFiles, ...uploadedNewFiles];

      await updateDoc(docRef, {
        complainantName: editForm.complainantName,
        subject: editForm.subject,
        source: editForm.source,
        receivedDate: Timestamp.fromDate(new Date(editForm.receivedDate)),
        notes: editForm.notes,
        files: allFiles,
        fileCount: allFiles.length,
        ...(allFiles.length > 0 ? {
          fileName: null,
          fileUrl: null,
          filePath: null
        } : {})
      });

      alert('แก้ไขเอกสารสำเร็จ!');
      setEditingDoc(null);
      setNewFiles([]);
      setDeletedFiles([]);
      loadDocuments();
    } catch (error) {
      console.error('Error updating document:', error);
      alert('เกิดข้อผิดพลาดในการแก้ไขเอกสาร');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (docToDelete: Document) => {
    setConfirmDelete(null);

    try {
      if (docToDelete.filePath) {
        await supabase.storage.from('documents').remove([docToDelete.filePath]);
      }
      
      if (docToDelete.files && docToDelete.files.length > 0) {
        const filePaths = docToDelete.files.map(f => f.filePath);
        await supabase.storage.from('documents').remove(filePaths);
      }
      
      await deleteDoc(doc(db, 'documents', docToDelete.id));
      alert('ลบเอกสารสำเร็จ!');
      loadDocuments();
    } catch (error) {
      console.error('Error deleting document:', error);
      alert('เกิดข้อผิดพลาดในการลบเอกสาร');
    }
  };

  const sources = ['all', ...Array.from(new Set(documents.map(doc => doc.source)))];

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = 
      doc.complainantName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.subject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.source.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesSource = selectedSource === 'all' || doc.source === selectedSource;
    
    return matchesSearch && matchesSource;
  });

  const formatThaiDateTime = (date: Date) => {
    const thaiDate = format(date, 'd MMMM yyyy', { locale: th });
    const thaiTime = format(date, 'HH:mm', { locale: th });
    return `${thaiDate} เวลา ${thaiTime} น.`;
  };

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
    <>
      <div className="min-h-screen bg-gray-50 py-4 sm:py-6 lg:py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          {/* Government Header */}
          <div className="bg-white rounded-lg shadow-md border-t-4 border-blue-600 p-4 sm:p-6 mb-6">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="text-4xl sm:text-5xl">📁</div>
              <div className="flex-1">
                <h1 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-800 mb-1">
                  จัดการเอกสารทั้งหมด
                </h1>
                <p className="text-sm sm:text-base text-gray-600">
                  ค้นหา แก้ไข และจัดการเอกสารในระบบ
                </p>
              </div>
            </div>
          </div>

          {/* Search & Filter Section */}
          <div className="bg-white rounded-lg shadow-md p-4 sm:p-6 mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              <div className="relative">
                <FiSearch className="absolute left-3 sm:left-4 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="ค้นหาจากชื่อผู้ร้อง, เรื่อง, แหล่งที่มา..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 sm:pl-12 pr-3 sm:pr-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                />
              </div>

              <select
                value={selectedSource}
                onChange={(e) => setSelectedSource(e.target.value)}
                className="px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
              >
                {sources.map(source => (
                  <option key={source} value={source}>
                    {source === 'all' ? 'แหล่งที่มา: ทั้งหมด' : `แหล่งที่มา: ${source}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-4 flex items-center justify-between text-sm sm:text-base">
              <div className="text-gray-600">
                พบ <span className="font-bold text-blue-600">{filteredDocuments.length}</span> รายการ 
                จากทั้งหมด <span className="font-bold text-gray-800">{documents.length}</span> รายการ
              </div>

              <button
                onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                className="flex items-center gap-2 px-3 py-1.5 bg-white border border-gray-300 hover:bg-gray-50 rounded-md text-gray-700 transition-colors text-sm font-medium shadow-sm"
              >
                {sortOrder === 'asc' ? (
                  <>
                    <FiArrowUp className="text-blue-600" />
                    <span>เรียง: เก่าสุด ➜ ล่าสุด</span>
                  </>
                ) : (
                  <>
                    <FiArrowDown className="text-blue-600" />
                    <span>เรียง: ล่าสุด ➜ เก่าสุด</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Documents List */}
          {filteredDocuments.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-8 sm:p-12 text-center">
              <FiFile size={48} className="mx-auto text-gray-300 mb-4 sm:w-16 sm:h-16" />
              <p className="text-lg sm:text-xl text-gray-600 font-medium">ไม่พบเอกสาร</p>
              <p className="text-sm text-gray-500 mt-2">ลองค้นหาด้วยคำอื่น หรือเปลี่ยนตัวกรอง</p>
            </div>
          ) : (
            <>
              {/* Desktop Table View */}
              <div className="hidden lg:block bg-white rounded-lg shadow-md overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-blue-600">
                      <tr>
                        <th className="px-4 py-4 text-left text-sm font-bold text-white whitespace-nowrap">#</th>
                        <th className="px-4 py-4 text-left text-sm font-bold text-white whitespace-nowrap">ชื่อผู้ร้อง</th>
                        <th className="px-4 py-4 text-left text-sm font-bold text-white whitespace-nowrap">เรื่อง</th>
                        <th className="px-4 py-4 text-left text-sm font-bold text-white whitespace-nowrap">มาจาก</th>
                        <th className="px-4 py-4 text-left text-sm font-bold text-white whitespace-nowrap">วันที่รับเรื่อง</th>
                        <th className="px-4 py-4 text-left text-sm font-bold text-white whitespace-nowrap">หมายเหตุ</th>
                        <th className="px-4 py-4 text-left text-sm font-bold text-white whitespace-nowrap">ไฟล์แนบ</th>
                        <th className="px-4 py-4 text-center text-sm font-bold text-white whitespace-nowrap" style={{minWidth: '180px'}}>จัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {filteredDocuments.map((document, index) => {
                        const hasMultipleFiles = document.files && document.files.length > 0;
                        const hasSingleFile = document.fileUrl && document.fileName;
                        const totalFiles = hasMultipleFiles ? document.files!.length : (hasSingleFile ? 1 : 0);
                        
                        return (
                          <tr key={document.id} className="hover:bg-blue-50 transition-colors">
                            <td className="px-4 py-4 text-sm text-gray-900 font-semibold">
                              {index + 1}
                            </td>
                            <td className="px-4 py-4">
                              <div className="text-sm font-medium text-gray-900">
                                {document.complainantName}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <div className="text-sm text-gray-900 font-medium max-w-xs">
                                {document.subject}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded-md text-xs font-medium">
                                {document.source}
                              </span>
                            </td>
                            <td className="px-4 py-4 text-sm text-gray-700 whitespace-nowrap">
                              {formatThaiDateTime(document.receivedDate)}
                            </td>
                            <td className="px-4 py-4">
                              <div className="text-xs text-gray-500 max-w-[200px] truncate" title={document.notes}>
                                {document.notes || '-'}
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              {totalFiles > 0 ? (
                                <div className="space-y-1">
                                  {hasMultipleFiles && document.files!.map((file, idx) => (
                                    <a
                                      key={idx}
                                      href={file.fileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-2 text-xs text-blue-600 hover:text-blue-800 hover:underline"
                                    >
                                      <FiDownload size={12} />
                                      <span className="truncate max-w-[150px]">{file.fileName}</span>
                                    </a>
                                  ))}
                                  {!hasMultipleFiles && hasSingleFile && (
                                    <a
                                      href={document.fileUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="flex items-center gap-2 text-xs text-blue-600 hover:text-blue-800 hover:underline"
                                    >
                                      <FiDownload size={12} />
                                      <span className="truncate max-w-[150px]">{document.fileName}</span>
                                    </a>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs text-gray-400">ไม่มีไฟล์</span>
                              )}
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center justify-center gap-2">
                                <button
                                  onClick={() => setViewingDoc(document)}
                                  className="p-2 bg-green-50 text-green-600 rounded-md hover:bg-green-100 transition-colors"
                                  title="ดูรายละเอียด"
                                >
                                  <FiFile size={16} />
                                </button>
                                <button
                                  onClick={() => handleEdit(document)}
                                  className="p-2 bg-blue-50 text-blue-600 rounded-md hover:bg-blue-100 transition-colors"
                                  title="แก้ไข"
                                >
                                  <FiEdit2 size={16} />
                                </button>
                                <button
                                  onClick={() => setConfirmDelete(document)}
                                  className="p-2 bg-red-50 text-red-600 rounded-md hover:bg-red-100 transition-colors"
                                  title="ลบ"
                                >
                                  <FiTrash2 size={16} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Mobile Card View */}
              <div className="lg:hidden space-y-4">
                {filteredDocuments.map((document, index) => {
                  const hasMultipleFiles = document.files && document.files.length > 0;
                  const hasSingleFile = document.fileUrl && document.fileName;
                  const totalFiles = hasMultipleFiles ? document.files!.length : (hasSingleFile ? 1 : 0);

                  return (
                    <div key={document.id} className="bg-white rounded-lg shadow-md border-l-4 border-blue-600 p-4">
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <span className="w-8 h-8 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                            {index + 1}
                          </span>
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-md text-xs font-medium">
                            {document.source}
                          </span>
                        </div>
                      </div>

                      <div className="space-y-2 mb-4">
                        <div>
                          <p className="text-xs font-medium text-gray-500">ชื่อผู้ร้อง</p>
                          <p className="text-sm font-semibold text-gray-900">{document.complainantName}</p>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-gray-500">เรื่อง</p>
                          <p className="text-sm font-medium text-gray-900">{document.subject}</p>
                        </div>

                        <div>
                          <p className="text-xs font-medium text-gray-500">วันที่รับเรื่อง</p>
                          <p className="text-sm text-gray-700">{formatThaiDateTime(document.receivedDate)}</p>
                        </div>

                        {document.notes && (
                          <div>
                            <p className="text-xs font-medium text-gray-500">หมายเหตุ</p>
                            <p className="text-sm text-gray-700 line-clamp-2">{document.notes}</p>
                          </div>
                        )}

                        {totalFiles > 0 && (
                          <div>
                            <p className="text-xs font-medium text-gray-500 mb-1">ไฟล์แนบ ({totalFiles})</p>
                            <div className="space-y-1">
                              {hasMultipleFiles && document.files!.slice(0, 2).map((file, idx) => (
                                <a
                                  key={idx}
                                  href={file.fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-2 text-xs text-blue-600 hover:text-blue-800 hover:underline"
                                >
                                  <FiDownload size={12} />
                                  <span className="truncate">{file.fileName}</span>
                                </a>
                              ))}
                              {!hasMultipleFiles && hasSingleFile && (
                                <a
                                  href={document.fileUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="flex items-center gap-2 text-xs text-blue-600 hover:text-blue-800 hover:underline"
                                >
                                  <FiDownload size={12} />
                                  <span className="truncate">{document.fileName}</span>
                                </a>
                              )}
                              {hasMultipleFiles && document.files!.length > 2 && (
                                <p className="text-xs text-gray-500">และอีก {document.files!.length - 2} ไฟล์</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2 pt-3 border-t border-gray-200">
                        <button
                          onClick={() => setViewingDoc(document)}
                          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-green-50 text-green-600 rounded-md hover:bg-green-100 transition-colors text-sm font-medium"
                        >
                          <FiFile size={16} />
                          <span>ดู</span>
                        </button>
                        <button
                          onClick={() => handleEdit(document)}
                          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-md hover:bg-blue-100 transition-colors text-sm font-medium"
                        >
                          <FiEdit2 size={16} />
                          <span>แก้ไข</span>
                        </button>
                        <button
                          onClick={() => setConfirmDelete(document)}
                          className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-red-50 text-red-600 rounded-md hover:bg-red-100 transition-colors text-sm font-medium"
                        >
                          <FiTrash2 size={16} />
                          <span>ลบ</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Edit Modal */}
      {editingDoc && (
        <>
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" 
            onClick={() => setEditingDoc(null)} 
          />
          
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col my-8">
              <div className="bg-blue-600 px-4 sm:px-6 py-4 flex items-center justify-between flex-shrink-0 rounded-t-lg">
                <h2 className="text-lg sm:text-xl font-bold text-white flex items-center gap-2">
                  <FiEdit2 size={20} className="sm:w-6 sm:h-6" />
                  <span>แก้ไขเอกสาร</span>
                </h2>
                <button
                  onClick={() => setEditingDoc(null)}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <FiX size={20} className="text-white sm:w-6 sm:h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <div className="space-y-4 sm:space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        ชื่อผู้ร้อง <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={editForm.complainantName}
                        onChange={(e) => setEditForm({ ...editForm, complainantName: e.target.value })}
                        className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                        placeholder="กรอกชื่อผู้ร้อง"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        มาจาก <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={editForm.source}
                        onChange={(e) => setEditForm({ ...editForm, source: e.target.value })}
                        className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                        placeholder="แผนก/หน่วยงาน"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        เรื่อง <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        value={editForm.subject}
                        onChange={(e) => setEditForm({ ...editForm, subject: e.target.value })}
                        className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                        placeholder="หัวข้อเอกสาร"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        วันที่รับเรื่อง <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        <select
                          value={parseInt(editForm.receivedDate.split('T')[0].split('-')[2])}
                          onChange={(e) => updateEditDate('d', parseInt(e.target.value))}
                          className="w-full px-2 py-2 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                        >
                          {days.map(d => (
                            <option key={d} value={d}>{d}</option>
                          ))}
                        </select>
                        
                        <select
                          value={parseInt(editForm.receivedDate.split('T')[0].split('-')[1]) - 1}
                          onChange={(e) => updateEditDate('m', parseInt(e.target.value))}
                          className="w-full px-2 py-2 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                        >
                          {thaiMonths.map((m, i) => (
                            <option key={i} value={i}>{m}</option>
                          ))}
                        </select>

                        <select
                          value={parseInt(editForm.receivedDate.split('T')[0].split('-')[0])}
                          onChange={(e) => updateEditDate('y', parseInt(e.target.value))}
                          className="w-full px-2 py-2 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                        >
                          {years.map(y => (
                            <option key={y} value={y}>{y + 543}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        เวลา <span className="text-red-500">*</span>
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          required
                          value={editForm.receivedDate.slice(11, 13)}
                          onChange={(e) => {
                            const date = editForm.receivedDate.slice(0, 10);
                            const minute = editForm.receivedDate.slice(14, 16);
                            setEditForm({ ...editForm, receivedDate: `${date}T${e.target.value}:${minute}` });
                          }}
                          className="w-full px-2 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                        >
                          <option value="">ชม.</option>
                          {Array.from({ length: 24 }, (_, i) => {
                            const hour = i.toString().padStart(2, '0');
                            return <option key={hour} value={hour}>{hour}</option>;
                          })}
                        </select>
                        <select
                          required
                          value={editForm.receivedDate.slice(14, 16)}
                          onChange={(e) => {
                            const date = editForm.receivedDate.slice(0, 10);
                            const hour = editForm.receivedDate.slice(11, 13);
                            setEditForm({ ...editForm, receivedDate: `${date}T${hour}:${e.target.value}` });
                          }}
                          className="w-full px-2 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900"
                        >
                          <option value="">นาที</option>
                          {Array.from({ length: 60 }, (_, i) => {
                            const minute = i.toString().padStart(2, '0');
                            return <option key={minute} value={minute}>{minute}</option>;
                          })}
                        </select>
                      </div>
                    </div>

                    <div>
                      {editForm.receivedDate && editForm.receivedDate.slice(11, 13) && editForm.receivedDate.slice(14, 16) && (
                        <div>
                          <label className="block text-sm font-semibold text-gray-700 mb-2">
                            วันที่-เวลาที่จะบันทึก
                          </label>
                          <div className="bg-green-50 border-2 border-green-200 rounded-md px-3 sm:px-4 py-2 sm:py-3">
                            <p className="text-sm sm:text-base font-bold text-gray-900">
                              📅 {formatThaiDateTime(new Date(editForm.receivedDate))}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      หมายเหตุ
                    </label>
                    <textarea
                      value={editForm.notes}
                      onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                      rows={4}
                      className="w-full px-3 sm:px-4 py-2 sm:py-3 text-sm sm:text-base border-2 border-gray-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all text-gray-900 resize-none"
                      placeholder="รายละเอียดเพิ่มเติม (ถ้ามี)"
                    />
                  </div>

                  {editingDoc.files && editingDoc.files.length > 0 && (
                    <div className="bg-blue-50 border-2 border-blue-200 p-3 sm:p-4 rounded-lg">
                      <p className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                        <FiFile className="text-blue-600" size={18} />
                        ไฟล์ที่แนบมาเดิม:
                      </p>
                      <div className="space-y-2">
                        {editingDoc.files
                          .map((file, index) => ({ file, index }))
                          .filter(({ file }) => !deletedFiles.some(df => df.filePath === file.filePath))
                          .map(({ file, index }) => (
                            <div key={index} className="bg-white px-3 sm:px-4 py-2 rounded-md flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                <FiFile className="text-blue-600 flex-shrink-0" size={16} />
                                <input
                                  type="text"
                                  value={file.fileName}
                                  onChange={(e) => handleRenameExistingFile(index, e.target.value)}
                                  className="w-full text-xs sm:text-sm text-gray-700 bg-transparent border-b border-blue-300 focus:border-blue-500 focus:outline-none px-1 py-0.5"
                                  placeholder="ชื่อไฟล์..."
                                />
                              </div>
                              <button
                                type="button"
                                onClick={() => handleDeleteFile(file)}
                                className="p-1.5 text-red-500 hover:text-red-700 hover:bg-red-100 rounded transition-colors flex-shrink-0"
                                title="ลบไฟล์นี้"
                              >
                                <FiTrash2 size={16} />
                              </button>
                            </div>
                          ))}
                        
                        {editingDoc.files.every(f => deletedFiles.some(df => df.filePath === f.filePath)) && (
                          <p className="text-sm text-gray-500 italic py-2">ไม่มีไฟล์เดิมเหลืออยู่</p>
                        )}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      เพิ่มไฟล์ใหม่
                    </label>
                    <div className="border-2 border-dashed border-gray-300 rounded-md p-4 sm:p-5 text-center hover:border-blue-500 transition-all">
                      <input
                        type="file"
                        multiple
                        onChange={handleAddNewFiles}
                        className="hidden"
                        id="edit-file-upload"
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                      />
                      <label htmlFor="edit-file-upload" className="cursor-pointer block">
                        <FiFile size={32} className="mx-auto text-gray-400 mb-2 sm:w-10 sm:h-10" />
                        <p className="text-xs sm:text-sm text-gray-600 mb-1">
                          คลิกเพื่อเลือกไฟล์ใหม่
                        </p>
                        <p className="text-xs text-gray-400">
                          PDF, Word, Excel, รูปภาพ
                        </p>
                      </label>
                    </div>

                    {newFiles.length > 0 && (
                      <div className="mt-3 space-y-2">
                        <p className="text-sm font-semibold text-gray-700">ไฟล์ใหม่ที่จะอัพโหลด:</p>
                        {newFiles.map((file, index) => (
                          <div
                            key={index}
                            className="flex items-center justify-between bg-green-50 border border-green-200 rounded-md p-2 sm:p-3"
                          >
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <FiFile className="text-green-600 flex-shrink-0" size={16} />
                              <div className="flex-1 min-w-0 mr-2">
                                <input
                                  type="text"
                                  value={file.customName}
                                  onChange={(e) => handleNewFileNameChange(index, e.target.value)}
                                  className="w-full text-xs sm:text-sm text-gray-700 bg-transparent border-b border-green-300 focus:border-green-500 focus:outline-none px-1 py-0.5"
                                  placeholder="ตั้งชื่อไฟล์..."
                                />
                                <div className="text-xs text-gray-500 mt-0.5 truncate">
                                  {file.file.name} ({(file.file.size / 1024).toFixed(1)} KB)
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveNewFile(index)}
                              className="ml-2 text-red-500 hover:text-red-700 hover:bg-red-100 rounded-full p-1 transition-all flex-shrink-0"
                            >
                              <FiX size={18} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex-shrink-0 bg-gray-50 px-4 sm:px-6 py-4 border-t flex flex-col sm:flex-row gap-2 sm:gap-3 rounded-b-lg">
                <button
                  onClick={() => setEditingDoc(null)}
                  className="w-full sm:flex-1 px-4 sm:px-5 py-2.5 sm:py-3 bg-white border-2 border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors font-semibold text-sm sm:text-base"
                  disabled={saving}
                >
                  ยกเลิก
                </button>
                <button
                  onClick={() => setConfirmSave(true)}
                  disabled={saving}
                  className="w-full sm:flex-1 flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-all font-semibold disabled:opacity-50 text-sm sm:text-base"
                >
                  {saving ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent"></div>
                      <span>กำลังบันทึก...</span>
                    </>
                  ) : (
                    <>
                      <FiSave size={18} />
                      <span>บันทึกการแก้ไข</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* View Document Modal - Same structure with responsive improvements */}
      {viewingDoc && (
        <>
          <div 
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40" 
            onClick={() => setViewingDoc(null)} 
          />
          
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 overflow-y-auto">
            <div className="bg-white rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] flex flex-col my-8">
              <div className="bg-green-600 px-4 sm:px-6 py-4 sm:py-5 flex items-center justify-between flex-shrink-0 rounded-t-lg">
                <div>
                  <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-white flex items-center gap-2 sm:gap-3">
                    <FiFile size={20} className="sm:w-7 sm:h-7" />
                    <span>รายละเอียดเอกสาร</span>
                  </h2>
                  <p className="text-green-100 text-xs sm:text-sm mt-1">ข้อมูลเอกสารฉบับนี้</p>
                </div>
                <button
                  onClick={() => setViewingDoc(null)}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <FiX size={20} className="text-white sm:w-6 sm:h-6" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 sm:p-6">
                <div className="space-y-4 sm:space-y-6">
                  <div className="bg-blue-50 rounded-lg p-4 sm:p-5 border-2 border-blue-200">
                    <h3 className="text-base sm:text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
                      📋 ข้อมูลเอกสาร
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase">
                          ชื่อผู้ร้อง
                        </label>
                        <div className="bg-white px-3 sm:px-4 py-2 sm:py-3 rounded-md border border-blue-200">
                          <p className="text-sm sm:text-base font-semibold text-gray-900">
                            {viewingDoc.complainantName}
                          </p>
                        </div>
                      </div>
                      
                      <div>
                        <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase">
                          มาจาก
                        </label>
                        <div className="bg-white px-3 sm:px-4 py-2 sm:py-3 rounded-md border border-blue-200">
                          <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded-md text-xs sm:text-sm font-medium">
                            {viewingDoc.source}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4">
                      <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase">
                        เรื่อง
                      </label>
                      <div className="bg-white px-3 sm:px-4 py-2 sm:py-3 rounded-md border border-blue-200">
                        <p className="text-sm sm:text-base font-semibold text-gray-900">
                          {viewingDoc.subject}
                        </p>
                      </div>
                    </div>

                    <div className="mt-4">
                      <label className="block text-xs font-semibold text-gray-600 mb-1 uppercase">
                        วันที่รับเรื่อง
                      </label>
                      <div className="bg-white px-3 sm:px-4 py-2 sm:py-3 rounded-md border border-blue-200 flex items-center gap-2">
                        <span className="text-xl sm:text-2xl">📅</span>
                        <p className="text-sm sm:text-base font-medium text-gray-900">
                          {formatThaiDateTime(viewingDoc.receivedDate)}
                        </p>
                      </div>
                    </div>
                  </div>

                  {viewingDoc.notes && (
                    <div className="bg-yellow-50 rounded-lg p-4 sm:p-5 border-2 border-yellow-200">
                      <h3 className="text-base sm:text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
                        📝 หมายเหตุ
                      </h3>
                      <div className="bg-white px-3 sm:px-4 py-3 sm:py-4 rounded-md border border-yellow-200">
                        <p className="text-sm sm:text-base text-gray-900 whitespace-pre-wrap leading-relaxed">
                          {viewingDoc.notes}
                        </p>
                      </div>
                    </div>
                  )}

                  {(() => {
                    const hasMultipleFiles = viewingDoc.files && viewingDoc.files.length > 0;
                    const hasSingleFile = viewingDoc.fileUrl && viewingDoc.fileName;
                    const totalFiles = hasMultipleFiles ? viewingDoc.files!.length : (hasSingleFile ? 1 : 0);
                    
                    if (totalFiles === 0) return null;

                    return (
                      <div className="bg-purple-50 rounded-lg p-4 sm:p-5 border-2 border-purple-200">
                        <h3 className="text-base sm:text-lg font-bold text-gray-800 mb-3 flex items-center gap-2">
                          📎 ไฟล์แนบทั้งหมด ({totalFiles} ไฟล์)
                        </h3>
                        <div className="space-y-2 sm:space-y-3">
                          {hasMultipleFiles && viewingDoc.files!.map((file, index) => (
                            <a
                              key={index}
                              href={file.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between bg-white px-3 sm:px-5 py-3 sm:py-4 rounded-md border-2 border-purple-200 hover:border-purple-400 hover:shadow-md transition-all group"
                            >
                              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                                <div className="p-2 sm:p-3 bg-purple-100 rounded-md group-hover:bg-purple-200 transition-colors">
                                  <FiFile className="text-purple-600" size={20} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm sm:text-base font-semibold text-gray-900 truncate group-hover:text-purple-600 transition-colors">
                                    {file.fileName}
                                  </p>
                                  <p className="text-xs text-gray-500 mt-0.5">
                                    คลิกเพื่อดาวน์โหลด
                                  </p>
                                </div>
                              </div>
                              <FiDownload className="text-purple-600 flex-shrink-0 ml-2 group-hover:scale-110 transition-transform" size={18} />
                            </a>
                          ))}
                          
                          {!hasMultipleFiles && hasSingleFile && (
                            <a
                              href={viewingDoc.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="flex items-center justify-between bg-white px-3 sm:px-5 py-3 sm:py-4 rounded-md border-2 border-purple-200 hover:border-purple-400 hover:shadow-md transition-all group"
                            >
                              <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
                                <div className="p-2 sm:p-3 bg-purple-100 rounded-md group-hover:bg-purple-200 transition-colors">
                                  <FiFile className="text-purple-600" size={20} />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-sm sm:text-base font-semibold text-gray-900 truncate group-hover:text-purple-600 transition-colors">
                                    {viewingDoc.fileName}
                                  </p>
                                  <p className="text-xs text-gray-500 mt-0.5">
                                    คลิกเพื่อดาวน์โหลด
                                  </p>
                                </div>
                              </div>
                              <FiDownload className="text-purple-600 flex-shrink-0 ml-2 group-hover:scale-110 transition-transform" size={18} />
                            </a>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="bg-gray-50 rounded-lg p-3 sm:p-4 border border-gray-200">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs sm:text-sm text-gray-600">
                      <span>🆔 รหัสเอกสาร: <span className="font-mono font-medium break-all">{viewingDoc.id}</span></span>
                      <span>📊 จำนวนไฟล์แนบ: <span className="font-semibold">{(() => {
                        const hasMultipleFiles = viewingDoc.files && viewingDoc.files.length > 0;
                        const hasSingleFile = viewingDoc.fileUrl && viewingDoc.fileName;
                        return hasMultipleFiles ? viewingDoc.files!.length : (hasSingleFile ? 1 : 0);
                      })()} ไฟล์</span></span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 px-4 sm:px-6 py-4 border-t flex flex-col sm:flex-row gap-2 sm:gap-3 rounded-b-lg">
                <button
                  onClick={() => setViewingDoc(null)}
                  className="w-full sm:flex-1 px-4 sm:px-5 py-2.5 sm:py-3 bg-white border-2 border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 transition-colors font-semibold text-sm sm:text-base"
                >
                  ปิด
                </button>
                <button
                  onClick={() => {
                    setViewingDoc(null);
                    handleEdit(viewingDoc);
                  }}
                  className="w-full sm:flex-1 flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-all font-semibold text-sm sm:text-base"
                >
                  <FiEdit2 size={18} />
                  <span>แก้ไขเอกสาร</span>
                </button>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Confirm Save Modal */}
      {confirmSave && (
        <>
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50" />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-2xl max-w-md w-full">
              <div className="p-4 sm:p-6">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FiSave size={24} className="text-blue-600 sm:w-8 sm:h-8" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 text-center mb-2">
                  ยืนยันการบันทึก
                </h3>
                <p className="text-sm sm:text-base text-gray-600 text-center mb-6">
                  คุณต้องการบันทึกการเปลี่ยนแปลงนี้ใช่หรือไม่?
                </p>
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <button
                    onClick={() => setConfirmSave(false)}
                    className="w-full sm:flex-1 px-4 py-2.5 sm:py-3 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors font-semibold text-sm sm:text-base"
                  >
                    ยกเลิก
                  </button>
                  <button
                    onClick={handleSaveEdit}
                    className="w-full sm:flex-1 px-4 py-2.5 sm:py-3 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-all font-semibold text-sm sm:text-base"
                  >
                    ยืนยันบันทึก
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Confirm Delete Modal */}
      {confirmDelete && (
        <>
          <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50" />
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-lg shadow-2xl max-w-md w-full">
              <div className="p-4 sm:p-6">
                <div className="w-12 h-12 sm:w-16 sm:h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <FiTrash2 size={24} className="text-red-600 sm:w-8 sm:h-8" />
                </div>
                <h3 className="text-lg sm:text-xl font-bold text-gray-900 text-center mb-2">
                  ยืนยันการลบ
                </h3>
                <p className="text-sm sm:text-base text-gray-600 text-center mb-2">
                  คุณแน่ใจหรือไม่ที่จะลบเอกสารนี้?
                </p>
                <div className="bg-red-50 border border-red-200 rounded-md p-3 mb-4 sm:mb-6">
                  <p className="text-xs sm:text-sm text-red-800 font-medium">
                    📄 {confirmDelete.subject}
                  </p>
                  <p className="text-xs text-red-600 mt-1">
                    โดย {confirmDelete.complainantName} • {confirmDelete.source}
                  </p>
                </div>
                <p className="text-xs text-red-600 text-center mb-4 sm:mb-6">
                  ⚠️ การลบนี้ไม่สามารถยกเลิกได้ ไฟล์ทั้งหมดจะถูกลบถาวร
                </p>
                <div className="flex flex-col sm:flex-row gap-2 sm:gap-3">
                  <button
                    onClick={() => setConfirmDelete(null)}
                    className="w-full sm:flex-1 px-4 py-2.5 sm:py-3 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors font-semibold text-sm sm:text-base"
                  >
                    ยกเลิก
                  </button>
                  <button
                    onClick={() => handleDelete(confirmDelete)}
                    className="w-full sm:flex-1 px-4 py-2.5 sm:py-3 bg-red-600 text-white rounded-md hover:bg-red-700 transition-all font-semibold text-sm sm:text-base"
                  >
                    ยืนยันลบ
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </>
  );
}