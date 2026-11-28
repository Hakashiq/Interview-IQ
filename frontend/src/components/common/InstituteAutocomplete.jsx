import { useState, useEffect, useRef, useCallback } from 'react';
import api from '../../api/axios';
import {
  HiOutlineAcademicCap,
  HiOutlineSearch,
  HiOutlineCheckCircle,
  HiOutlineX,
  HiOutlinePlusCircle,
  HiOutlineExclamationCircle,
  HiOutlineLocationMarker,
  HiOutlineRefresh,
  HiOutlinePencilAlt,
  HiOutlineCheck
} from 'react-icons/hi';
import toast from 'react-hot-toast';

export default function InstituteAutocomplete({
  value,
  onChange,
  onBlur,
  error,
  disabled = false,
  userEmail = '',
  required = true
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const [searchError, setSearchError] = useState(null);

  // Missing institute request modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalSubmitting, setModalSubmitting] = useState(false);
  const [modalData, setModalData] = useState({
    instituteName: '',
    city: '',
    state: '',
    country: 'India',
    userEmail: userEmail || ''
  });

  const wrapperRef = useRef(null);
  const inputRef = useRef(null);
  const debounceTimerRef = useRef(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event) {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync userEmail to modalData if userEmail changes
  useEffect(() => {
    if (userEmail && !modalData.userEmail) {
      setModalData(prev => ({ ...prev, userEmail }));
    }
  }, [userEmail, modalData.userEmail]);

  // Fetch institutes with query
  const performSearch = useCallback(async (searchQuery) => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      setIsOpen(false);
      return;
    }

    setLoading(true);
    setSearchError(null);

    try {
      const res = await api.get('/institutes/search', {
        params: { query: trimmed }
      });
      const data = res.data?.data || (Array.isArray(res.data) ? res.data : []);
      setResults(data);
      setHighlightedIndex(-1);
      setIsOpen(true);
    } catch (err) {
      console.error('Failed to search institutes:', err);
      setSearchError('Unable to load institute suggestions. Please check connection or retry.');
      setResults([]);
      setIsOpen(true);
    } finally {
      setLoading(false);
    }
  }, []);

  // Handle typing with 300ms debounce
  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (val.trim().length >= 2) {
      setLoading(true);
      debounceTimerRef.current = setTimeout(() => {
        performSearch(val);
      }, 300);
    } else {
      setLoading(false);
      setResults([]);
      setIsOpen(false);
      setHighlightedIndex(-1);
    }
  };

  // Keyboard navigation inside search dropdown
  const handleKeyDown = (e) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' && query.trim().length >= 2) {
        setIsOpen(true);
      }
      return;
    }

    const totalItems = results.length + (query.trim().length >= 2 ? 1 : 0);

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setHighlightedIndex(prev => (prev < totalItems - 1 ? prev + 1 : 0));
        break;
      case 'ArrowUp':
        e.preventDefault();
        setHighlightedIndex(prev => (prev > 0 ? prev - 1 : totalItems - 1));
        break;
      case 'Enter':
        e.preventDefault();
        if (highlightedIndex >= 0 && highlightedIndex < results.length) {
          handleSelectInstitute(results[highlightedIndex]);
        } else if (highlightedIndex === results.length || results.length === 0) {
          if (query.trim().length >= 2) {
            handleSelectCustom(query.trim());
          }
        }
        break;
      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        break;
      case 'Tab':
        setIsOpen(false);
        break;
      default:
        break;
    }
  };

  // Select a verified institute from dropdown
  const handleSelectInstitute = (inst) => {
    onChange({
      id: inst.id,
      name: inst.name,
      code: inst.code,
      city: inst.city,
      state: inst.state,
      country: inst.country,
      status: inst.status || 'VERIFIED',
      isCustom: false,
      isPending: false
    });
    setIsOpen(false);
    setQuery('');
    setResults([]);
  };

  // Select custom typed name directly (Option 3 Direct Typing)
  const handleSelectCustom = (customName) => {
    if (!customName || customName.trim().length < 2) return;
    onChange({
      id: null,
      name: customName.trim(),
      code: null,
      city: null,
      state: null,
      country: 'India',
      status: 'CUSTOM',
      isCustom: true,
      isPending: false
    });
    setIsOpen(false);
    setQuery('');
    setResults([]);
  };

  // Clear selected institute
  const handleClearSelection = () => {
    onChange(null);
    setQuery('');
    setResults([]);
    setTimeout(() => {
      inputRef.current?.focus();
    }, 50);
  };

  // Open modal to request missing institution
  const handleOpenRequestModal = () => {
    setModalData({
      instituteName: query.trim(),
      city: '',
      state: '',
      country: 'India',
      userEmail: userEmail || ''
    });
    setIsOpen(false);
    setIsModalOpen(true);
  };

  // Submit missing institute request
  const handleModalSubmit = async (e) => {
    e.preventDefault();
    if (!modalData.instituteName.trim() || modalData.instituteName.trim().length < 2) {
      toast.error('Please enter a valid institution name (at least 2 characters)');
      return;
    }

    setModalSubmitting(true);
    try {
      await api.post('/institutes/request', {
        instituteName: modalData.instituteName.trim(),
        city: modalData.city.trim() || null,
        state: modalData.state.trim() || null,
        country: modalData.country.trim() || 'India',
        userEmail: modalData.userEmail.trim() || null
      });

      toast.success('Institution request submitted! It will be verified by administration.');
      
      onChange({
        id: null,
        name: modalData.instituteName.trim(),
        code: null,
        city: modalData.city.trim() || '',
        state: modalData.state.trim() || '',
        country: modalData.country.trim() || 'India',
        status: 'PENDING',
        isCustom: false,
        isPending: true
      });

      setIsModalOpen(false);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to submit institution request. Please try again.';
      toast.error(msg);
    } finally {
      setModalSubmitting(false);
    }
  };

  // Highlight matching characters in suggestions
  const highlightMatch = (text, matchStr) => {
    if (!matchStr || !text) return text;
    const parts = text.split(new RegExp(`(${matchStr.replace(/[-/\\^$*+?.()|[\]{}]/g, '\\$&')})`, 'gi'));
    return parts.map((part, i) =>
      part.toLowerCase() === matchStr.toLowerCase() ? (
        <span key={i} className="text-blue-600 font-semibold bg-blue-50/60 rounded px-0.5">
          {part}
        </span>
      ) : (
        part
      )
    );
  };

  return (
    <div className="relative" ref={wrapperRef}>
      {/* 1. Selected Institute Card View */}
      {value ? (
        <div className="flex items-center justify-between p-2.5 bg-slate-50/80 border border-slate-200 rounded-lg group hover:border-slate-300 transition-colors">
          <div className="flex items-center gap-2.5 min-w-0 pr-2">
            <div className={`w-7 h-7 rounded-md flex items-center justify-center flex-shrink-0 ${
              value.isCustom
                ? 'bg-purple-100 text-purple-700'
                : value.isPending
                ? 'bg-amber-100 text-amber-700'
                : 'bg-blue-100 text-blue-700'
            }`}>
              <HiOutlineAcademicCap className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-xs font-semibold text-slate-900 truncate" title={value.name}>
                  {value.name}
                </span>
                {value.isCustom ? (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                    Custom institution
                  </span>
                ) : value.isPending ? (
                  <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200">
                    Pending review
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200">
                    <HiOutlineCheckCircle className="w-3 h-3 text-blue-600" />
                    Verified
                  </span>
                )}
              </div>
              {(value.city || value.state) && (
                <p className="text-[11px] text-slate-500 truncate flex items-center gap-1 mt-0.5">
                  <HiOutlineLocationMarker className="w-3 h-3 text-slate-400" />
                  <span>
                    {[value.city, value.state, value.country].filter(Boolean).join(', ')}
                  </span>
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={handleClearSelection}
            disabled={disabled}
            className="text-xs text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 p-1.5 rounded transition-colors flex-shrink-0"
            title="Change institution"
            aria-label="Change institution"
          >
            <HiOutlineX className="w-3.5 h-3.5" />
          </button>
        </div>
      ) : (
        /* 2. Search Input View */
        <div className="relative">
          <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-3.5 h-3.5 pointer-events-none" />
          <input
            ref={inputRef}
            id="institute-autocomplete"
            type="text"
            role="combobox"
            aria-expanded={isOpen}
            aria-autocomplete="list"
            aria-controls="institute-suggestions-list"
            aria-activedescendant={
              highlightedIndex >= 0 ? `institute-item-${highlightedIndex}` : undefined
            }
            value={query}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              if (query.trim().length >= 2) {
                setIsOpen(true);
              }
            }}
            onBlur={() => {
              if (onBlur) onBlur();
            }}
            disabled={disabled}
            placeholder="Search college name or type custom..."
            className={`w-full pl-8 pr-8 py-1.5 rounded border text-xs text-slate-900 placeholder-slate-400 focus:outline-none transition-colors ${
              error
                ? 'border-red-500 bg-red-50/20 focus:border-red-500'
                : 'border-slate-200 bg-white focus:border-slate-400 focus:ring-1 focus:ring-blue-500/20'
            }`}
            autoComplete="off"
            required={required}
          />

          {/* Right indicator: spinner or clear button */}
          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center">
            {loading ? (
              <div
                className="w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"
                aria-label="Searching institutes"
              />
            ) : query ? (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setResults([]);
                  setIsOpen(false);
                  inputRef.current?.focus();
                }}
                className="text-slate-400 hover:text-slate-600 p-0.5 rounded"
                aria-label="Clear search input"
              >
                <HiOutlineX className="w-3.5 h-3.5" />
              </button>
            ) : null}
          </div>
        </div>
      )}

      {/* 3. Search Suggestions Dropdown */}
      {isOpen && !value && (
        <div
          id="institute-suggestions-list"
          role="listbox"
          className="absolute z-30 left-0 right-0 mt-1 max-h-64 overflow-y-auto bg-white border border-slate-200 rounded-lg shadow-lg py-1 text-xs divide-y divide-slate-100"
        >
          {loading ? (
            <div className="py-3 px-3 text-center text-slate-500 flex items-center justify-center gap-2">
              <div className="w-3.5 h-3.5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
              <span>Searching verified directory...</span>
            </div>
          ) : searchError ? (
            <div className="p-3 text-center space-y-2">
              <p className="text-[11px] text-red-600 flex items-center justify-center gap-1">
                <HiOutlineExclamationCircle className="w-3.5 h-3.5" />
                <span>{searchError}</span>
              </p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => performSearch(query)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:text-blue-700 bg-blue-50 px-2 py-1 rounded"
                >
                  <HiOutlineRefresh className="w-3 h-3" />
                  <span>Retry</span>
                </button>
                {query.trim().length >= 2 && (
                  <button
                    type="button"
                    onClick={() => handleSelectCustom(query.trim())}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-700 hover:text-slate-900 bg-slate-100 px-2 py-1 rounded"
                  >
                    <span>Use "{query.trim()}" directly</span>
                  </button>
                )}
              </div>
            </div>
          ) : results.length > 0 ? (
            <>
              <div className="px-3 py-1 text-[10px] font-medium uppercase tracking-wider text-slate-400 bg-slate-50/60">
                Live Directory Matches ({results.length})
              </div>
              {results.map((inst, index) => (
                <div
                  key={inst.id}
                  id={`institute-item-${index}`}
                  role="option"
                  aria-selected={highlightedIndex === index}
                  onMouseEnter={() => setHighlightedIndex(index)}
                  onClick={() => handleSelectInstitute(inst)}
                  className={`px-3 py-2 cursor-pointer transition-colors flex items-center justify-between gap-2 ${
                    highlightedIndex === index
                      ? 'bg-blue-50 text-blue-900'
                      : 'hover:bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">
                      {highlightMatch(inst.name, query)}
                    </div>
                    {(inst.city || inst.state) && (
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {[inst.city, inst.state, inst.country].filter(Boolean).join(', ')}
                      </div>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 flex-shrink-0">
                    <span className="text-[10px] text-blue-600 font-medium">Select</span>
                  </div>
                </div>
              ))}

              {/* Quick direct-typing action row below live results */}
              {query.trim().length >= 2 && (
                <div
                  onClick={() => handleSelectCustom(query.trim())}
                  className={`px-3 py-2 cursor-pointer border-t border-slate-100 flex items-center justify-between gap-2 transition-colors ${
                    highlightedIndex === results.length
                      ? 'bg-blue-50 text-blue-900'
                      : 'bg-slate-50/70 hover:bg-slate-100 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <HiOutlinePencilAlt className="w-3.5 h-3.5 text-blue-600 flex-shrink-0" />
                    <span className="truncate text-xs">
                      Use custom: <span className="font-semibold text-slate-900">"{query.trim()}"</span>
                    </span>
                  </div>
                  <span className="text-[10px] font-semibold text-blue-600 flex-shrink-0">
                    Use custom &rarr;
                  </span>
                </div>
              )}
            </>
          ) : query.trim().length >= 2 ? (
            /* Option 3 Direct Typing Fallback when 0 matches */
            <div className="p-3.5 text-center space-y-2.5">
              <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-500 mx-auto flex items-center justify-center">
                <HiOutlineAcademicCap className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-800">
                  No directory match for "{query.trim()}"
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  You can proceed immediately using this name or request official review.
                </p>
              </div>
              <div className="flex flex-col gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => handleSelectCustom(query.trim())}
                  className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-md text-xs font-medium bg-[#171C2B] text-white hover:bg-slate-800 transition-colors shadow-xs"
                >
                  <HiOutlineCheck className="w-3.5 h-3.5" />
                  <span>Use "{query.trim()}" as institution</span>
                </button>
                <button
                  type="button"
                  onClick={handleOpenRequestModal}
                  className="text-[11px] font-medium text-slate-500 hover:text-blue-600 transition-colors py-0.5"
                >
                  Request official directory addition
                </button>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* 4. Request Missing Institution Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div
            className="bg-white rounded-xl shadow-xl border border-slate-200 max-w-md w-full p-5 space-y-4 animate-fade-in"
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
                  <HiOutlineAcademicCap className="w-4 h-4" />
                </div>
                <div>
                  <h3 id="modal-title" className="text-sm font-semibold text-slate-900">
                    Request Institution Addition
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Submit your college to the verified directory
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded"
                aria-label="Close modal"
              >
                <HiOutlineX className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="space-y-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Institution Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={modalData.instituteName}
                  onChange={(e) => setModalData(prev => ({ ...prev, instituteName: e.target.value }))}
                  placeholder="e.g. National Institute of Technology"
                  className="w-full px-3 py-1.5 rounded border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    City
                  </label>
                  <input
                    type="text"
                    value={modalData.city}
                    onChange={(e) => setModalData(prev => ({ ...prev, city: e.target.value }))}
                    placeholder="e.g. Trichy"
                    className="w-full px-3 py-1.5 rounded border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-700 mb-1">
                    State
                  </label>
                  <input
                    type="text"
                    value={modalData.state}
                    onChange={(e) => setModalData(prev => ({ ...prev, state: e.target.value }))}
                    placeholder="e.g. Tamil Nadu"
                    className="w-full px-3 py-1.5 rounded border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 mb-1">
                  Country
                </label>
                <input
                  type="text"
                  value={modalData.country}
                  onChange={(e) => setModalData(prev => ({ ...prev, country: e.target.value }))}
                  placeholder="e.g. India"
                  className="w-full px-3 py-1.5 rounded border border-slate-200 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-100 rounded transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={modalSubmitting}
                  className="px-3.5 py-1.5 text-xs font-medium text-white bg-[#171C2B] hover:bg-slate-800 rounded transition-colors shadow-xs flex items-center gap-1.5 disabled:opacity-50"
                >
                  {modalSubmitting ? (
                    <>
                      <div className="w-3 h-3 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      <span>Submitting...</span>
                    </>
                  ) : (
                    <span>Submit &amp; Select</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
