import React, { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import api, { toAbsoluteUrl } from '@/services/api';
import { Cropper, CircleStencil } from 'react-advanced-cropper';
import 'react-advanced-cropper/dist/style.css';

const ProfilePictureUpload = React.forwardRef(({ open: externalOpen, onOpenChange, customTrigger }, ref) => {
  const { user, updateProfile } = useAuth();
  const [internalOpen, setInternalOpen] = useState(false);
  
  // Use external control if provided, otherwise use internal state
  const isOpen = externalOpen !== undefined ? externalOpen : internalOpen;
  const setIsOpen = onOpenChange || setInternalOpen;
  const [uploading, setUploading] = useState(false);
  const [previewUrl, setPreviewUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [isGif, setIsGif] = useState(false);
  const fileInputRef = useRef(null);
  const cropperRef = useRef(null);
  const [error, setError] = useState('');

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    setError('');
    setIsGif(false);
    if (file) {
      // Check file type
      if (!file.type.startsWith('image/')) {
        setError('Please select an image file (JPEG, PNG, GIF)');
        return;
      }

      // Check file size (5MB)
      if (file.size > 5 * 1024 * 1024) {
        setError('File size must be less than 5MB');
        return;
      }

      // Check if it's a GIF
      const fileIsGif = file.type === 'image/gif';
      setIsGif(fileIsGif);
      setSelectedFile(file);

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => {
        setPreviewUrl(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile || !previewUrl) {
      setError('Please select an image first');
      return;
    }

    setUploading(true);
    setError('');
    
    try {
      const formData = new FormData();

      if (isGif) {
        // For GIFs, upload the original file to preserve animation
        formData.append('profilePic', selectedFile, selectedFile.name);
      } else {
        // For other images, use the cropper
        const cropper = cropperRef.current;
        if (!cropper) {
          setError('Cropper is not ready yet');
          setUploading(false);
          return;
        }

        const canvas = cropper.getCanvas();
        if (!canvas) {
          setError('Unable to crop the image. Please try another image.');
          setUploading(false);
          return;
        }

        const blob = await new Promise((resolve) =>
          canvas.toBlob((b) => resolve(b), 'image/jpeg', 0.9)
        );
        if (!blob) {
          setError('Failed to process the cropped image');
          setUploading(false);
          return;
        }

        formData.append('profilePic', blob, 'avatar.jpg');
      }

      console.log('📤 Uploading profile picture...');

      // Use the correct endpoint
      const response = await api.post('/upload/profile', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
        timeout: 30000 // 30 second timeout
      });

      console.log('✅ Profile picture upload successful:', response.data);

      // Update profile in context
      if (response.data.user) {
        updateProfile(response.data.user);
      }
      
      setIsOpen(false);
      setPreviewUrl('');
      setSelectedFile(null);
      
      // Clear file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
    } catch (error) {
      console.error('❌ Error uploading profile picture:', error);
      
      let errorMessage = 'Failed to upload profile picture';
      if (error.response?.data?.message) {
        errorMessage = error.response.data.message;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      setError(errorMessage);
    } finally {
      setUploading(false);
    }
  };

  const getProfilePicUrl = () => toAbsoluteUrl(user?.profilePic || '');

  const handleRemove = async () => {
    if (uploading) return;
    setError('');
    try {
      setUploading(true);
      // Call backend to clear the profile picture
      const res = await api.patch('/upload/profile/clear');
      if (res?.data) {
        const updatedUser = res.data.user || res.data;
        updateProfile(updatedUser);
      } else {
        updateProfile({ profilePic: '' });
      }
      setPreviewUrl('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setIsOpen(false);
    } catch (e) {
      console.error('❌ Error removing profile picture:', e);
      setError(e?.response?.data?.message || 'Failed to remove profile picture');
    } finally {
      setUploading(false);
    }
  };

  const handleDialogClose = () => {
    if (!uploading) {
      setIsOpen(false);
      setPreviewUrl('');
      setSelectedFile(null);
      setIsGif(false);
      setError('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const defaultTrigger = (
    <Button variant="ghost" className="p-0 h-auto rounded-full">
      <div className="relative">
        <div className="relative w-12 h-12 rounded-full overflow-hidden border-2 border-border shadow-md hover:opacity-90 transition-opacity cursor-pointer bg-card">
          {getProfilePicUrl() ? (
            <img 
              src={getProfilePicUrl()} 
              alt="Profile" 
              className="w-full h-full object-cover"
              loading="lazy"
              decoding="async"
              onError={(e) => {
                console.error('Failed to load profile picture:', getProfilePicUrl());
                e.target.style.display = 'none';
              }}
            />
          ) : (
            <div
              className="w-full h-full flex items-center justify-center text-sm font-semibold"
              style={{ backgroundColor: 'oklch(var(--primary) / 0.12)', color: 'var(--primary)' }}
              aria-label={`${user?.username || 'User'} initials avatar`}
            >
              {(user?.username?.charAt(0) || 'U').toUpperCase()}
            </div>
          )}
        </div>
        <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-primary rounded-full border-2 border-white flex items-center justify-center">
          <svg className="w-2 h-2 text-white" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M4 5a2 2 0 00-2 2v8a2 2 0 002 2h12a2 2 0 002-2V7a2 2 0 00-2-2h-1.586a1 1 0 01-.707-.293l-1.121-1.121A2 2 0 0011.172 3H8.828a2 2 0 00-1.414.586L6.293 4.707A1 1 0 015.586 5H4zm6 9a3 3 0 100-6 3 3 0 000 6z" clipRule="evenodd" />
          </svg>
        </div>
      </div>
    </Button>
  );

  return (
    <Dialog open={isOpen} onOpenChange={(open) => {
      if (!open && !uploading) {
        handleDialogClose();
      } else {
        setIsOpen(open);
      }
    }}>
      {customTrigger ? (
        <DialogTrigger asChild>
          <div className="inline-block">{customTrigger}</div>
        </DialogTrigger>
      ) : (
        <DialogTrigger asChild>
          {defaultTrigger}
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-md max-h-[90vh] overflow-hidden flex flex-col max-w-[calc(100vw-2rem)]">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle>Update Profile Picture</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 overflow-y-auto flex-1 min-h-0">
          {/* Current Profile Picture */}
          <div className="flex flex-col items-center gap-2">
            <div className="relative w-24 h-24 rounded-full overflow-hidden border-4 border-border shadow-lg bg-card">
              {getProfilePicUrl() ? (
                <img 
                  src={getProfilePicUrl()} 
                  alt="Current Profile" 
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    console.error('Failed to load current profile picture');
                    e.target.style.display = 'none';
                  }}
                />
              ) : (
                <div
                  className="w-full h-full flex items-center justify-center text-2xl font-semibold"
                  style={{ backgroundColor: 'oklch(var(--primary) / 0.12)', color: 'var(--primary)' }}
                  aria-label={`${user?.username || 'User'} initials avatar`}
                >
                  {(user?.username?.charAt(0) || 'U').toUpperCase()}
                </div>
              )}
            </div>
            {getProfilePicUrl() && (
              <Button 
                type="button"
                variant="outline"
                size="sm"
                className="mt-1"
                onClick={handleRemove}
                disabled={uploading}
              >
                Remove picture
              </Button>
            )}
          </div>

          {/* File Input */}
          <div>
            <Input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              ref={fileInputRef}
              className="cursor-pointer"
              disabled={uploading}
            />
            <p className="text-xs text-gray-500 mt-1">
              Select an image file (JPEG, PNG, GIF) - max 5MB
            </p>
            {error && (
              <p className="text-sm text-destructive mt-1">{error}</p>
            )}
          </div>

          {/* Cropper or GIF Preview */}
          {previewUrl && (
            <div className="space-y-2 flex-shrink-0">
              {isGif ? (
                <>
                  <p className="text-sm font-medium text-center">GIF Preview</p>
                  <p className="text-xs text-muted-foreground text-center">GIFs are uploaded as-is to preserve animation</p>
                  <div className="relative overflow-hidden rounded-full border border-border bg-muted/20 mx-auto w-32 h-32">
                    <img 
                      src={previewUrl} 
                      alt="GIF Preview" 
                      className="w-full h-full object-cover"
                    />
                  </div>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-center">Crop your photo</p>
                  <div className="relative overflow-hidden rounded-md border border-border bg-muted/20 mx-auto" style={{ maxWidth: '280px' }}>
                    <div 
                      className="mx-auto"
                      style={{ 
                        height: '200px',
                        width: '100%',
                        position: 'relative',
                        overflow: 'hidden'
                      }}
                    >
                      <Cropper
                        ref={cropperRef}
                        src={previewUrl}
                        style={{ 
                          width: '100%',
                          height: '100%'
                        }}
                        stencilComponent={CircleStencil}
                        stencilProps={{ aspectRatio: 1 }}
                        imageRestriction="stencil"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Upload Button */}
          <Button 
            onClick={handleUpload} 
            disabled={uploading || !previewUrl}
            className="w-full"
          >
            {uploading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                Uploading...
              </>
            ) : (
              'Upload Profile Picture'
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
});

ProfilePictureUpload.displayName = 'ProfilePictureUpload';

export default ProfilePictureUpload;