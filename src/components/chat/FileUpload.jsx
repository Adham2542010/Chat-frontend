import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogDescription,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import api from '@/services/api';
import { Paperclip, UploadCloud, X, FileText, Music, Video } from 'lucide-react';

const formatFileSize = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
};

const FileUpload = ({ conversationId, onFileSent }) => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadMode, setUploadMode] = useState('single');
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef(null);
  const uploadInProgressRef = useRef(false);

  const processFiles = (rawFiles) => {
    if (uploadInProgressRef.current) return;
    const files = Array.from(rawFiles || []);
    if (files.length === 0) return;

    const uniqueFiles = files.filter(
      (file, index, self) =>
        index ===
        self.findIndex((f) => f.name === file.name && f.size === file.size && f.type === file.type)
    );

    const hasMultipleFiles = uniqueFiles.length > 1;
    const hasNonImageFiles = uniqueFiles.some((file) => !file.type.startsWith('image/'));
    if (hasMultipleFiles && hasNonImageFiles) {
      toast('Select only images when uploading multiple files', { variant: 'error' });
      return;
    }

    const oversizedFiles = uniqueFiles.filter((file) => file.size > 10 * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      toast('Some files exceed the 10MB limit', { variant: 'error' });
      return;
    }

    setUploadMode(hasMultipleFiles ? 'multiple' : 'single');
    if (hasMultipleFiles && uniqueFiles.length > 10) {
      toast('Maximum 10 images per batch', { variant: 'info' });
      setSelectedFiles(uniqueFiles.slice(0, 10));
    } else {
      setSelectedFiles(uniqueFiles);
    }
  };

  const handleUpload = async () => {
    if (uploadInProgressRef.current || selectedFiles.length === 0 || !conversationId) return;

    uploadInProgressRef.current = true;
    setUploading(true);

    try {
      const isMultipleImages =
        selectedFiles.length > 1 && selectedFiles.every((f) => f.type.startsWith('image/'));
      const batchId = isMultipleImages
        ? `batch-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`
        : null;
      const batchTotal = isMultipleImages ? selectedFiles.length : null;
      const uploadedMessages = [];

      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        const formData = new FormData();
        formData.append('file', file);
        formData.append('conversationId', conversationId);
        if (batchId) {
          formData.append('batchId', batchId);
          formData.append('batchIndex', i.toString());
          formData.append('batchTotal', batchTotal.toString());
        }
        try {
          const response = await api.post('/upload/messages', formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 30000,
          });
          uploadedMessages.push(response.data);
          if (i < selectedFiles.length - 1) {
            await new Promise((r) => setTimeout(r, 80));
          }
        } catch (fileError) {
          if (fileError?.response?.status === 403) {
            toast("You can't message this user", { variant: 'error' });
            break;
          }
          toast(`Failed to upload ${file.name}`, { variant: 'error' });
        }
      }

      uploadedMessages.forEach((msg) => {
        if (msg && msg._id) onFileSent(msg);
      });

      setIsOpen(false);
      setSelectedFiles([]);
      setUploadMode('single');
    } catch (error) {
      toast(error.response?.data?.message || 'Upload failed', { variant: 'error' });
    } finally {
      setUploading(false);
      uploadInProgressRef.current = false;
    }
  };

  const removeFile = (index) => {
    setSelectedFiles((prev) => {
      const next = prev.filter((_, i) => i !== index);
      if (next.length <= 1) setUploadMode('single');
      return next;
    });
  };

  const handleClose = () => {
    if (uploadInProgressRef.current) return;
    setIsOpen(false);
    setSelectedFiles([]);
    setUploadMode('single');
    setIsDragging(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getFileIconEl = (file) => {
    if (file.type.startsWith('audio/')) return <Music className="h-6 w-6" />;
    if (file.type.startsWith('video/')) return <Video className="h-6 w-6" />;
    return <FileText className="h-6 w-6" />;
  };

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open && !uploadInProgressRef.current) handleClose();
        else setIsOpen(open);
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="h-10 w-10 rounded-full text-muted-foreground hover:text-primary-soft-foreground hover:bg-primary-soft shrink-0 transition-colors"
          title={t('fileUpload.sendFile')}
        >
          <Paperclip className="h-[19px] w-[19px]" />
        </Button>
      </DialogTrigger>

      <DialogContent className="sm:max-w-lg rounded-3xl p-6 border-border/80 bg-card shadow-card">
        <DialogHeader className="space-y-1">
          <DialogTitle className="text-lg font-bold">
            {selectedFiles.length === 0
              ? t('fileUpload.sendFile')
              : uploadMode === 'multiple'
              ? t('fileUpload.sendImages', { count: selectedFiles.length })
              : t('fileUpload.sendFile')}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {uploadMode === 'multiple'
              ? t('fileUpload.multipleImagesNote')
              : t('fileUpload.selectFiles')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 mt-2">
          {/* Drag-and-drop zone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              processFiles(e.dataTransfer.files);
            }}
            onClick={() => !uploading && fileInputRef.current?.click()}
            className={`cursor-pointer rounded-2xl border-2 border-dashed p-6 text-center transition-all ${
              isDragging
                ? 'border-primary bg-primary-soft/60'
                : 'border-border hover:border-primary/40 bg-surface-subtle/40'
            }`}
          >
            <input
              type="file"
              onChange={(e) => {
                processFiles(e.target.files);
                e.target.value = '';
              }}
              ref={fileInputRef}
              className="hidden"
              accept="image/*,audio/*,video/*,.pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx"
              multiple
              disabled={uploading}
            />
            <div className="w-11 h-11 rounded-2xl bg-primary-soft text-primary-soft-foreground mx-auto flex items-center justify-center mb-2.5">
              <UploadCloud className="h-5 w-5" />
            </div>
            <p className="text-sm font-semibold text-foreground">Drop files here or browse</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Images, videos, audio, and documents up to 10MB
            </p>
          </div>

          {selectedFiles.length > 0 && (
            <div className="rounded-2xl border border-border/70 bg-surface-subtle/40 p-3">
              {uploadMode === 'single' && selectedFiles[0]?.type.startsWith('image/') ? (
                <div className="relative">
                  <img
                    src={URL.createObjectURL(selectedFiles[0])}
                    alt={selectedFiles[0].name}
                    className="w-full max-h-60 object-contain rounded-xl bg-card"
                  />
                  <button
                    type="button"
                    onClick={() => removeFile(0)}
                    disabled={uploading}
                    className="cursor-pointer absolute top-2 end-2 h-7 w-7 rounded-full bg-card/90 text-foreground border border-border shadow-sm flex items-center justify-center hover:bg-destructive hover:text-destructive-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                  <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
                    <span className="truncate font-medium text-foreground">{selectedFiles[0].name}</span>
                    <span>{formatFileSize(selectedFiles[0].size)}</span>
                  </div>
                </div>
              ) : uploadMode === 'single' ? (
                <div className="flex items-center gap-3 p-2">
                  <div className="w-12 h-12 rounded-xl bg-primary-soft text-primary-soft-foreground flex items-center justify-center shrink-0">
                    {getFileIconEl(selectedFiles[0])}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{selectedFiles[0].name}</p>
                    <p className="text-xs text-muted-foreground">{formatFileSize(selectedFiles[0].size)}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(0)}
                    disabled={uploading}
                    className="cursor-pointer h-8 w-8 rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive flex items-center justify-center"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 max-h-56 overflow-y-auto">
                  {selectedFiles.map((file, idx) => (
                    <div key={`${file.name}-${idx}`} className="relative aspect-square rounded-xl overflow-hidden bg-card">
                      <img
                        src={URL.createObjectURL(file)}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => removeFile(idx)}
                        disabled={uploading}
                        className="cursor-pointer absolute top-1 end-1 h-5 w-5 rounded-full bg-black/60 text-white flex items-center justify-center"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={handleClose} disabled={uploading} className="rounded-xl">
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              onClick={handleUpload}
              disabled={uploading || selectedFiles.length === 0}
              className="rounded-xl"
              style={{
                background:
                  selectedFiles.length > 0
                    ? 'linear-gradient(135deg, var(--bubble-own) 0%, var(--bubble-own-end) 100%)'
                    : undefined,
              }}
            >
              {uploading ? (
                <span className="flex items-center gap-2">
                  <span className="h-3.5 w-3.5 rounded-full border-2 border-primary-foreground/40 border-t-primary-foreground animate-spin" />
                  {t('fileUpload.uploading', { count: selectedFiles.length })}
                </span>
              ) : (
                t('fileUpload.sendFiles', { count: selectedFiles.length })
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default FileUpload;
