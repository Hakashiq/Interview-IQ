/**
 * Centralized Form & Input Validation Utilities
 * Matching backend constraints and standard client-side safeguards.
 */

// Email regex adhering to standard RFC 5322 specifications
const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

// Standard phone format permitting international plus and 7-15 digits
const PHONE_REGEX = /^\+?[0-9\s\-()]{7,20}$/;

export function isValidEmail(email = '') {
  if (!email || typeof email !== 'string') return false;
  return EMAIL_REGEX.test(email.trim());
}

export function validateEmail(email = '') {
  const trimmed = (email || '').trim();
  if (!trimmed) {
    return { isValid: false, error: 'Email address is required' };
  }
  if (!EMAIL_REGEX.test(trimmed)) {
    return { isValid: false, error: 'Please enter a valid email address (e.g. user@domain.com)' };
  }
  return { isValid: true, error: '' };
}

export function validateFullName(name = '') {
  const trimmed = (name || '').trim();
  if (!trimmed) {
    return { isValid: false, error: 'Full name is required' };
  }
  if (trimmed.length < 2) {
    return { isValid: false, error: 'Full name must be at least 2 characters' };
  }
  if (trimmed.length > 100) {
    return { isValid: false, error: 'Full name cannot exceed 100 characters' };
  }
  return { isValid: true, error: '' };
}

export function validatePhone(phone = '', required = false) {
  const trimmed = (phone || '').trim();
  if (!trimmed) {
    if (required) {
      return { isValid: false, error: 'Phone number is required' };
    }
    return { isValid: true, error: '' };
  }
  if (!PHONE_REGEX.test(trimmed)) {
    return { isValid: false, error: 'Please enter a valid phone number (7-15 digits)' };
  }
  return { isValid: true, error: '' };
}

export function validateUrl(url = '', fieldLabel = 'URL', required = false) {
  const trimmed = (url || '').trim();
  if (!trimmed) {
    if (required) {
      return { isValid: false, error: `${fieldLabel} is required` };
    }
    return { isValid: true, error: '' };
  }
  try {
    const parsed = new URL(trimmed.startsWith('http://') || trimmed.startsWith('https://') ? trimmed : `https://${trimmed}`);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { isValid: false, error: `${fieldLabel} must use http or https` };
    }
    return { isValid: true, error: '' };
  } catch {
    return { isValid: false, error: `Please enter a valid ${fieldLabel}` };
  }
}

export function validateDocumentFile(file, {
  maxSizeMB = 10,
  allowedExtensions = ['.pdf', '.docx', '.doc']
} = {}) {
  if (!file) {
    return { isValid: false, error: 'Please select a file to upload' };
  }
  if (file.size === 0) {
    return { isValid: false, error: 'The selected file is empty' };
  }
  const maxBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return { isValid: false, error: `File size exceeds the ${maxSizeMB}MB limit (${(file.size / (1024 * 1024)).toFixed(1)}MB)` };
  }

  const fileName = (file.name || '').toLowerCase();
  const hasValidExt = allowedExtensions.some(ext => fileName.endsWith(ext.toLowerCase()));
  if (!hasValidExt) {
    return {
      isValid: false,
      error: `Invalid file format. Allowed formats: ${allowedExtensions.join(', ').toUpperCase()}`
    };
  }

  return { isValid: true, error: '' };
}

export function validateImageFile(file, {
  maxSizeMB = 5,
  allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp']
} = {}) {
  if (!file) {
    return { isValid: false, error: 'Please select an image' };
  }
  if (file.size === 0) {
    return { isValid: false, error: 'The selected image is empty' };
  }
  const maxBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return { isValid: false, error: `Image size exceeds the ${maxSizeMB}MB limit` };
  }

  const fileName = (file.name || '').toLowerCase();
  const hasValidExt = allowedExtensions.some(ext => fileName.endsWith(ext.toLowerCase()));
  if (!hasValidExt) {
    return {
      isValid: false,
      error: `Invalid image format. Allowed formats: ${allowedExtensions.join(', ').toUpperCase()}`
    };
  }

  return { isValid: true, error: '' };
}

export function validateFutureDate(dateString) {
  if (!dateString) {
    return { isValid: false, error: 'Date and time are required' };
  }
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    return { isValid: false, error: 'Invalid date format' };
  }
  if (date <= new Date()) {
    return { isValid: false, error: 'Scheduled time must be in the future' };
  }
  return { isValid: true, error: '' };
}
