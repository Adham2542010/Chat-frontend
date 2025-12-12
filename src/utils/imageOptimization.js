/**
 * Image optimization utilities
 * Provides lazy loading, WebP/AVIF support, and placeholder generation
 */

/**
 * Generate a blurred placeholder data URL
 */
export const generateBlurPlaceholder = (width = 20, height = 20) => {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  
  // Create a simple gradient placeholder
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#f3f4f6');
  gradient.addColorStop(1, '#e5e7eb');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  
  return canvas.toDataURL();
};

/**
 * Check if browser supports WebP
 */
export const supportsWebP = () => {
  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  return canvas.toDataURL('image/webp').indexOf('data:image/webp') === 0;
};

/**
 * Check if browser supports AVIF
 */
export const supportsAVIF = async () => {
  return new Promise((resolve) => {
    const avif = new Image();
    avif.onload = avif.onerror = () => {
      resolve(avif.height === 2);
    };
    avif.src = 'data:image/avif;base64,AAAAIGZ0eXBhdmlmAAAAAGF2aWZtaWYxbWlhZk1BMUIAAADybWV0YQAAAAAAAAAoaGRscgAAAAAAAAAAcGljdAAAAAAAAAAAAAAAAGxpYmF2aWYAAAAADnBpdG0AAAAAAAEAAAAeaWxvYwAAAABEAAABAAEAAAABAAABGgAAAB0AAAAoaWluZgAAAAAAAQAAABppbmZlAgAAAAABAABhdjAxQ29sb3IAAAAAamlwcnAAAABLaXBjbwAAABRpc3BlAAAAAAAAAAIAAAACAAAAEHBpeGkAAAAAAwgICAAAAAxhdjFDgQ0MAAAAABNjb2xybmNseAACAAIAAYAAAAAXaXBtYQAAAAAAAAABAAEEAQKDBAAAACVtZGF0EgAKCBgABogQEAwgMg8f8D///8WfhwB8+ErK42A=';
  });
};

/**
 * Get optimized image srcset
 */
export const getImageSrcSet = (baseUrl, sizes = [400, 800, 1200]) => {
  if (!baseUrl) return '';
  
  // For now, return the original URL
  // In production, you would generate multiple sizes and formats
  // This would typically be done server-side or via a CDN
  return baseUrl;
};

/**
 * Get optimized image sizes attribute
 */
export const getImageSizes = (maxWidth = '100vw') => {
  return `(max-width: 640px) 100vw, (max-width: 1024px) 50vw, ${maxWidth}`;
};

/**
 * Lazy load image with IntersectionObserver
 */
export const createLazyImageObserver = (callback) => {
  if (typeof window === 'undefined' || !('IntersectionObserver' in window)) {
    // Fallback for browsers without IntersectionObserver
    return null;
  }

  return new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          callback(entry.target);
          // Stop observing once loaded
          observer.unobserve(entry.target);
        }
      });
    },
    {
      rootMargin: '50px', // Start loading 50px before image enters viewport
      threshold: 0.01
    }
  );
};

/**
 * Optimized Image component props helper
 */
export const getOptimizedImageProps = (src, alt = '', className = '') => {
  const blurPlaceholder = generateBlurPlaceholder();
  
  return {
    src,
    alt,
    className,
    loading: 'lazy' as const,
    decoding: 'async' as const,
    style: {
      backgroundColor: '#f3f4f6',
      backgroundImage: `url(${blurPlaceholder})`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    },
    onError: (e) => {
      // Hide broken images
      e.currentTarget.style.display = 'none';
    },
  };
};


