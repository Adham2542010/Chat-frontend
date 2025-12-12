import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import api from '@/services/api';

const FileUpload = ({ conversationId, onFileSent }) => {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadMode, setUploadMode] = useState('single');
  const fileInputRef = useRef(null);
  const uploadInProgressRef = useRef(false);

  const handleFileSelect = (event) => {
    if (uploadInProgressRef.current) {
      console.log('⚠️ Upload already in progress, ignoring new file selection');
      return;
    }

    const files = Array.from(event.target.files);
    
    if (files.length === 0) return;

    // Reset file input immediately to prevent duplicate processing
    event.target.value = '';

    // Check for duplicate files in current selection
    const uniqueFiles = files.filter((file, index, self) => 
      index === self.findIndex(f => 
        f.name === file.name && 
        f.size === file.size && 
        f.type === file.type
      )
    );

    if (uniqueFiles.length !== files.length) {
      console.log('⚠️ Removed duplicate files from selection');
    }

    // Determine upload mode based on file count and types
    const hasMultipleFiles = uniqueFiles.length > 1;
    const hasNonImageFiles = uniqueFiles.some(file => !file.type.startsWith('image/'));
    
    if (hasMultipleFiles && hasNonImageFiles) {
      alert('For multiple file uploads, please select only image files. For other file types, upload one at a time.');
      return;
    }

    // Set upload mode
    setUploadMode(hasMultipleFiles ? 'multiple' : 'single');

    // Check file sizes
    const oversizedFiles = uniqueFiles.filter(file => file.size > 10 * 1024 * 1024);
    if (oversizedFiles.length > 0) {
      alert('Some files exceed 10MB limit. Please select smaller files.');
      return;
    }

    // Limit to 10 files for multiple uploads
    if (hasMultipleFiles && uniqueFiles.length > 10) {
      alert('Maximum 10 files allowed for multiple upload');
      setSelectedFiles(uniqueFiles.slice(0, 10));
    } else {
      setSelectedFiles(uniqueFiles);
    }
  };

  const handleUpload = async () => {
    if (uploadInProgressRef.current) {
      console.log('⚠️ Upload already in progress');
      return;
    }

    if (selectedFiles.length === 0 || !conversationId) return;

    uploadInProgressRef.current = true;
    setUploading(true);

    try {
      console.log('🚀 Starting upload for conversation:', conversationId);
      console.log('📁 Files to upload:', selectedFiles.map(f => ({ 
        name: f.name, 
        type: f.type, 
        size: f.size 
      })));

      // Generate batchId for multiple image uploads
      const isMultipleImages = selectedFiles.length > 1 && selectedFiles.every(f => f.type.startsWith('image/'));
      const batchId = isMultipleImages ? `batch-${Date.now()}-${Math.random().toString(36).substr(2, 9)}` : null;
      const batchTotal = isMultipleImages ? selectedFiles.length : null;

      // Upload files sequentially to prevent race conditions
      const uploadedMessages = [];
      
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        console.log(`📤 Uploading file ${i + 1}/${selectedFiles.length}:`, file.name);

        const formData = new FormData();
        formData.append('file', file);
        formData.append('conversationId', conversationId);
        
        // Add batch info for multiple images
        if (batchId) {
          formData.append('batchId', batchId);
          formData.append('batchIndex', i.toString());
          formData.append('batchTotal', batchTotal.toString());
        }

        try {
          const response = await api.post('/upload/messages', formData, {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
            timeout: 30000 // 30 second timeout
          });
          
          console.log(`✅ Upload successful for ${file.name}:`, response.data._id);
          uploadedMessages.push(response.data);
          
          // Small delay between uploads to prevent backend overload
          if (i < selectedFiles.length - 1) {
            await new Promise(resolve => setTimeout(resolve, 100));
          }
          
        } catch (fileError) {
          const status = fileError?.response?.status;
          const serverMsg = fileError?.response?.data?.message;
          if (status === 403) {
            alert("You can’t message this user");
            // Stop processing more files on 403
            break;
          }
          console.error(`❌ Upload failed for ${file.name}:`, fileError.response?.data);
          // Continue with other files even if one fails
        }
      }

      console.log('🎉 All uploads completed. Total successful:', uploadedMessages.length);
      
      // Call onFileSent for each successfully uploaded message
      uploadedMessages.forEach(message => {
        if (message && message._id) {
          onFileSent(message);
        }
      });
      
      // Reset state
      setIsOpen(false);
      setSelectedFiles([]);
      setUploadMode('single');
      
    } catch (error) {
      console.error('💥 Error in upload process:', error);
      alert('Failed to upload files: ' + (error.response?.data?.message || error.message));
    } finally {
      setUploading(false);
      uploadInProgressRef.current = false;
    }
  };

  const removeFile = (index) => {
    setSelectedFiles(prev => {
      const newFiles = prev.filter((_, i) => i !== index);
      if (newFiles.length <= 1) {
        setUploadMode('single');
      }
      return newFiles;
    });
  };

  const getFileIcon = (file) => {
    if (file.type.startsWith('image/')) return '🖼️';
    if (file.type.startsWith('audio/')) return '🎵';
    if (file.type.startsWith('video/')) return '🎥';
    if (file.type === 'application/pdf') return '📄';
    if (file.type.includes('word') || file.type.includes('document')) return '📝';
    if (file.type.includes('excel') || file.type.includes('spreadsheet')) return '📊';
    if (file.type.includes('powerpoint') || file.type.includes('presentation')) return '📑';
    return '📎';
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getAcceptString = () => {
    return "image/*,audio/*,video/*,.pdf,.doc,.docx,.txt,.xls,.xlsx,.ppt,.pptx";
  };

  // Define getDialogTitle function
  const getDialogTitle = () => {
    if (selectedFiles.length === 0) return t('fileUpload.sendFile');
    if (uploadMode === 'multiple') return t('fileUpload.sendImages', { count: selectedFiles.length });
    
    const file = selectedFiles[0];
    if (file.type.startsWith('audio/')) return t('fileUpload.sendAudio');
    if (file.type.startsWith('video/')) return t('fileUpload.sendVideo');
    if (file.type.startsWith('image/')) return t('fileUpload.sendImage');
    return t('fileUpload.sendFile');
  };

  // Define getInstructions function
  const getInstructions = () => {
    if (uploadMode === 'multiple') {
      return t('fileUpload.multipleImagesNote');
    }
    return t('fileUpload.uploadDescription');
  };

  const handleDialogClose = () => {
    if (!uploadInProgressRef.current) {
      setIsOpen(false);
      setSelectedFiles([]);
      setUploadMode('single');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open && !uploadInProgressRef.current) {
        handleDialogClose();
      } else {
        setIsOpen(open);
      }
    }}>
      <DialogTrigger asChild>
        <Button 
          variant="ghost" 
          size="icon" 
          className="h-12 w-12 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-accent"
        >
          <PaperclipIcon className="h-5 w-5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-2xl" onInteractOutside={handleDialogClose}>
        <DialogHeader>
          <DialogTitle className="text-foreground">{getDialogTitle()}</DialogTitle>
          <p className="text-sm text-muted-foreground">
            {getInstructions()}
          </p>
        </DialogHeader>
        
        {/* Add DialogDescription to fix the accessibility warning */}
        <DialogDescription className="sr-only">
          {t('fileUpload.uploadDescription')}
        </DialogDescription>
        
        <div className="space-y-4">
          {/* File Input */}
          <div>
            <Input
              type="file"
              onChange={handleFileSelect}
              ref={fileInputRef}
              className="cursor-pointer bg-background text-foreground border-border file:text-foreground file:bg-accent file:border-0 file:rounded-md file:px-3 file:py-1 file:me-4 file:text-sm"
              accept={getAcceptString()}
              multiple={true}
              disabled={uploading}
            />
            <p className="text-xs text-muted-foreground mt-1">
              {uploadMode === 'multiple' 
                ? t('fileUpload.selectMultiple')
                : t('fileUpload.selectFiles')
              }
            </p>
          </div>

          {/* Files Preview */}
          {selectedFiles.length > 0 && (
            <div className="border border-border rounded-xl p-4 bg-muted/20 backdrop-blur-sm">
              {/* Single image - large preview */}
              {uploadMode === 'single' && selectedFiles[0]?.type.startsWith('image/') ? (
                <div className="relative group">
                  <div className="relative overflow-hidden rounded-lg bg-black/5 dark:bg-white/5">
                    <img 
                      src={URL.createObjectURL(selectedFiles[0])} 
                      alt={selectedFiles[0].name}
                      className="w-full max-h-72 object-contain mx-auto"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                  <button
                    onClick={() => removeFile(0)}
                    className="absolute top-2 end-2 bg-destructive/90 hover:bg-destructive text-destructive-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm shadow-lg transition-all hover:scale-110"
                    disabled={uploading}
                  >
                    ×
                  </button>
                  <div className="mt-3 flex items-center justify-between text-sm">
                    <span className="text-foreground font-medium truncate max-w-[70%]">{selectedFiles[0].name}</span>
                    <span className="text-muted-foreground">{formatFileSize(selectedFiles[0].size)}</span>
                  </div>
                </div>
              ) : uploadMode === 'single' && !selectedFiles[0]?.type.startsWith('image/') ? (
                /* Single non-image file */
                <div className="relative p-4 border border-border rounded-lg bg-card">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-xl bg-primary/10 flex items-center justify-center text-2xl flex-shrink-0">
                      {getFileIcon(selectedFiles[0])}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-foreground truncate">{selectedFiles[0].name}</p>
                      <p className="text-sm text-muted-foreground">{formatFileSize(selectedFiles[0].size)}</p>
                      <p className="text-xs text-muted-foreground/70 capitalize mt-1">
                        {selectedFiles[0].type.split('/')[0]} • {selectedFiles[0].type.split('/')[1]}
                      </p>
                    </div>
                    <button
                      onClick={() => removeFile(0)}
                      className="bg-destructive/90 hover:bg-destructive text-destructive-foreground rounded-full w-8 h-8 flex items-center justify-center text-sm shadow-md transition-all hover:scale-110 flex-shrink-0"
                      disabled={uploading}
                    >
                      ×
                    </button>
                  </div>
                </div>
              ) : (
                /* Multiple images grid */
                <div className="max-h-80 overflow-y-auto">
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {selectedFiles.map((file, index) => (
                      <div key={`${file.name}-${file.size}-${index}`} className="relative group aspect-square">
                        <div className="absolute inset-0 rounded-lg overflow-hidden bg-black/5 dark:bg-white/5">
                          <img 
                            src={URL.createObjectURL(file)} 
                            alt={file.name}
                            className="w-full h-full object-cover transition-transform group-hover:scale-105"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                        </div>
                        <button
                          onClick={() => removeFile(index)}
                          className="absolute top-1 end-1 bg-destructive/90 hover:bg-destructive text-destructive-foreground rounded-full w-6 h-6 flex items-center justify-center text-xs shadow-lg opacity-0 group-hover:opacity-100 transition-all hover:scale-110 z-10"
                          disabled={uploading}
                        >
                          ×
                        </button>
                        <div className="absolute bottom-0 inset-x-0 p-2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <p className="text-white text-xs truncate drop-shadow-lg">{formatFileSize(file.size)}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-primary mt-3 text-center font-medium">
                    {t('fileUpload.imagesReady', { count: selectedFiles.length })}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Upload Button */}
          <Button 
            onClick={handleUpload} 
            disabled={uploading || selectedFiles.length === 0 || uploadInProgressRef.current}
            className="w-full"
          >
            {uploading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-primary-foreground me-2"></div>
                {t('fileUpload.uploading', { count: selectedFiles.length })}
              </>
            ) : (
              t('fileUpload.sendFiles', { count: selectedFiles.length })
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Paperclip Icon Component
const PaperclipIcon = ({ className }) => (
  <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
  </svg>
);

export default FileUpload;