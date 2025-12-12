/**
 * Detects if text contains Arabic or other RTL characters
 * @param {string} text - The text to check
 * @returns {boolean} - True if text contains RTL characters
 */
export const isRTL = (text) => {
  if (!text || typeof text !== 'string') return false;
  
  // Arabic Unicode range: \u0600-\u06FF
  // Hebrew Unicode range: \u0590-\u05FF
  // Persian/Farsi Unicode range: \u06A0-\u06FF
  const rtlRegex = /[\u0600-\u06FF\u0590-\u05FF\u06A0-\u06FF]/;
  return rtlRegex.test(text);
};

/**
 * Detects the dominant direction of text (for mixed content)
 * @param {string} text - The text to analyze
 * @returns {'ltr'|'rtl'} - The dominant direction
 */
export const getTextDirection = (text) => {
  if (!text || typeof text !== 'string') return 'ltr';
  
  // Remove emojis and whitespace for direction detection
  // Emoji regex: covers most emoji ranges
  const emojiRegex = /[\u{1F300}-\u{1F9FF}]|[\u{2600}-\u{26FF}]|[\u{2700}-\u{27BF}]|[\u{1F900}-\u{1F9FF}]|[\u{1F1E0}-\u{1F1FF}]|[\u{1F600}-\u{1F64F}]|[\u{1F680}-\u{1F6FF}]|[\u{1F700}-\u{1F77F}]|[\u{1F780}-\u{1F7FF}]|[\u{1F800}-\u{1F8FF}]|[\u{1FA00}-\u{1FAFF}]|[\u{1FA70}-\u{1FAFF}]|[\u{200D}]|[\u{FE0F}]/gu;
  const textWithoutEmojis = text.replace(emojiRegex, '').replace(/\s/g, '');
  
  if (!textWithoutEmojis) return 'ltr'; // If only emojis, default to LTR
  
  const rtlChars = (textWithoutEmojis.match(/[\u0600-\u06FF\u0590-\u05FF\u06A0-\u06FF]/g) || []).length;
  const totalChars = textWithoutEmojis.length;
  
  // If more than 30% of characters are RTL, consider it RTL
  return rtlChars > totalChars * 0.3 ? 'rtl' : 'ltr';
};

/**
 * Gets the appropriate dir attribute for an element
 * @param {string} text - The text content
 * @returns {string} - 'rtl' or 'ltr'
 */
export const getDir = (text) => {
  return getTextDirection(text);
};

