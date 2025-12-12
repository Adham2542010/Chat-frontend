import { motion, useMotionValue, useTransform, useReducedMotion } from 'motion/react';
import { useState, useRef, useEffect } from 'react';
import './Stack.css';

// Hook to detect low-end device
const useIsLowEndDevice = () => {
  const [isLowEnd, setIsLowEnd] = useState(false);
  
  useEffect(() => {
    // Check for low-end device indicators
    const checkDevice = () => {
      // Check hardware concurrency (CPU cores)
      const cores = navigator.hardwareConcurrency || 4;
      // Check device memory (in GB)
      const memory = navigator.deviceMemory || 4;
      // Check if it's a mobile device
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      // Consider low-end if: less than 4 cores, less than 4GB RAM, or old mobile
      setIsLowEnd(cores < 4 || memory < 4 || (isMobile && cores < 6));
    };
    
    checkDevice();
  }, []);
  
  return isLowEnd;
};

function CardRotate({ children, onSendToBack, sensitivity, onImageClick, reduceMotion = false }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  // Reduce 3D rotation intensity for weak devices
  const rotateX = useTransform(y, [-100, 100], reduceMotion ? [15, -15] : [60, -60]);
  const rotateY = useTransform(x, [-100, 100], reduceMotion ? [-15, 15] : [-60, 60]);
  const isDraggingRef = useRef(false);
  const dragStartPos = useRef({ x: 0, y: 0 });

  function handleDragStart(_, info) {
    isDraggingRef.current = true;
    dragStartPos.current = { x: info.point.x, y: info.point.y };
  }

  function handleDragEnd(_, info) {
    const dragDistance = Math.sqrt(
      Math.pow(info.point.x - dragStartPos.current.x, 2) + 
      Math.pow(info.point.y - dragStartPos.current.y, 2)
    );
    
    if (dragDistance > 5) {
      isDraggingRef.current = true;
    }
    
    if (Math.abs(info.offset.x) > sensitivity || Math.abs(info.offset.y) > sensitivity) {
      onSendToBack();
    } else {
      x.set(0);
      y.set(0);
    }
    
    setTimeout(() => {
      isDraggingRef.current = false;
    }, 100);
  }

  function handleClick(e) {
    if (!isDraggingRef.current && onImageClick) {
      e.stopPropagation();
      onImageClick();
    }
  }

  return (
    <motion.div
      className="card-rotate"
      style={{ x, y, rotateX, rotateY }}
      drag
      dragConstraints={{ top: 0, right: 0, bottom: 0, left: 0 }}
      dragElastic={0.6}
      whileTap={{ cursor: 'grabbing' }}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onClick={handleClick}
    >
      {children}
    </motion.div>
  );
}

// Calculate size preserving aspect ratio within max bounds
function calcSize(naturalW, naturalH, maxW, maxH) {
  if (!naturalW || !naturalH) return { width: maxW, height: maxH };
  const ratio = naturalW / naturalH;
  let w = naturalW, h = naturalH;
  if (w > maxW) { w = maxW; h = w / ratio; }
  if (h > maxH) { h = maxH; w = h * ratio; }
  return { width: Math.round(w), height: Math.round(h) };
}

export default function Stack({
  randomRotation = false,
  sensitivity = 200,
  maxSize = { width: 150, height: 200 },
  cardsData = [],
  animationConfig = { stiffness: 260, damping: 20 },
  sendToBackOnClick = false,
  onImageClick = null
}) {
  const [cards, setCards] = useState(cardsData);
  const [sizes, setSizes] = useState({});
  const [containerSize, setContainerSize] = useState({ width: maxSize.width, height: maxSize.height });
  const [ready, setReady] = useState(false);
  
  // Performance optimizations for weak devices
  const prefersReducedMotion = useReducedMotion();
  const isLowEnd = useIsLowEndDevice();
  const shouldReduceAnimations = prefersReducedMotion || isLowEnd;

  // Load all images and calculate their sizes
  useEffect(() => {
    if (cardsData.length === 0) return;
    
    let mounted = true;
    const newSizes = {};
    let maxW = 0, maxH = 0;
    let loaded = 0;

    cardsData.forEach((card) => {
      const img = new Image();
      img.onload = () => {
        if (!mounted) return;
        const size = calcSize(img.naturalWidth, img.naturalHeight, maxSize.width, maxSize.height);
        newSizes[card.id] = size;
        maxW = Math.max(maxW, size.width);
        maxH = Math.max(maxH, size.height);
        loaded++;
        if (loaded === cardsData.length) {
          setSizes(newSizes);
          setContainerSize({ width: maxW, height: maxH });
          setReady(true);
        }
      };
      img.onerror = () => {
        if (!mounted) return;
        newSizes[card.id] = { width: maxSize.width, height: maxSize.height };
        loaded++;
        if (loaded === cardsData.length) {
          setSizes(newSizes);
          setContainerSize({ width: maxW || maxSize.width, height: maxH || maxSize.height });
          setReady(true);
        }
      };
      img.src = card.img;
    });

    return () => { mounted = false; };
  }, [cardsData, maxSize.width, maxSize.height]);

  const sendToBack = (id) => {
    setCards((prev) => {
      const newCards = [...prev];
      const idx = newCards.findIndex((c) => c.id === id);
      const [card] = newCards.splice(idx, 1);
      newCards.unshift(card);
      return newCards;
    });
  };

  if (cards.length === 0 || !ready) return null;

  return (
    <div
      className="stack-container"
      data-image-stack="true"
      style={{
        width: containerSize.width,
        height: containerSize.height,
        perspective: 600
      }}
    >
      {cards.map((card, index) => {
        const randomRotate = randomRotation ? Math.random() * 10 - 5 : 0;
        const originalIndex = cardsData.findIndex((c) => c.id === card.id);
        const cardSize = sizes[card.id] || { width: maxSize.width, height: maxSize.height };

        // Center each card within the container
        const offsetX = (containerSize.width - cardSize.width) / 2;
        const offsetY = (containerSize.height - cardSize.height) / 2;

        return (
          <CardRotate
            key={card.id}
            onSendToBack={() => sendToBack(card.id)}
            sensitivity={sensitivity}
            onImageClick={() => onImageClick && onImageClick(originalIndex !== -1 ? originalIndex : index)}
            reduceMotion={shouldReduceAnimations}
          >
            <motion.div
              className="card"
              onClick={() => sendToBackOnClick && sendToBack(card.id)}
              animate={{
                rotateZ: shouldReduceAnimations ? 0 : (cards.length - index - 1) * 4 + randomRotate,
                scale: shouldReduceAnimations ? 1 : 1 + index * 0.06 - cards.length * 0.06,
                transformOrigin: '90% 90%',
                x: offsetX,
                y: offsetY
              }}
              initial={false}
              transition={shouldReduceAnimations ? { duration: 0.1 } : {
                type: 'spring',
                stiffness: animationConfig.stiffness,
                damping: animationConfig.damping
              }}
              style={{
                width: cardSize.width,
                height: cardSize.height,
                // Use GPU acceleration
                willChange: shouldReduceAnimations ? 'auto' : 'transform'
              }}
            >
              <img src={card.img} alt={`card-${card.id}`} className="card-image" />
            </motion.div>
          </CardRotate>
        );
      })}
    </div>
  );
}
