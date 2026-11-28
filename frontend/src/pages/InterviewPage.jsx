import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import toast from 'react-hot-toast';
import api from '../api/axios';
import {
  HiOutlineAcademicCap, HiOutlineClipboardList, HiOutlineLightningBolt,
  HiOutlineArrowRight, HiOutlineClock,
  HiOutlineChartBar, HiOutlineCode, HiOutlineCalendar, HiOutlineCheck,
  HiOutlineExclamationCircle
} from 'react-icons/hi';
import { validateFutureDate } from '../utils/validators';

const jobRoles = [
  { id: 'SDE', label: 'Software Engineer', desc: 'Algorithms, data structures & system fundamentals', icon: HiOutlineCode },
  { id: 'Full Stack', label: 'Full Stack Developer', desc: 'Frontend architecture, REST APIs & databases', icon: HiOutlineLightningBolt },
  { id: 'Backend', label: 'Backend Developer', desc: 'Microservices, distributed caching & DB scale', icon: HiOutlineClipboardList },
  { id: 'Data Engineer', label: 'Data Engineer', desc: 'Pipelines, SQL, warehousing & ETL workflows', icon: HiOutlineChartBar },
  { id: 'RESUME', label: 'Resume-Based Interview', desc: 'Custom questions generated from your uploaded CV', icon: HiOutlineAcademicCap },
];

const subjects = [
  { id: 'OOP', label: 'Object-Oriented Programming (OOP)', icon: HiOutlineCode },
  { id: 'Database', label: 'Database (DBMS / SQL)', icon: HiOutlineClipboardList },
  { id: 'CN', label: 'Computer Networks (CN)', icon: HiOutlineLightningBolt },
  { id: 'OS', label: 'Operating Systems (OS)', icon: HiOutlineAcademicCap },
  { id: 'DSA', label: 'Data Structures & Algorithms (DSA)', icon: HiOutlineCode },
  { id: 'Java', label: 'Core Java & Collections', icon: HiOutlineCode },
  { id: 'Spring Boot', label: 'Spring Boot Framework', icon: HiOutlineLightningBolt },
  { id: 'React', label: 'React Frontend Ecosystem', icon: HiOutlineClipboardList },
  { id: 'System Design', label: 'System Design & High Availability', icon: HiOutlineChartBar },
  { id: 'REST API', label: 'REST API & Web Services Architecture', icon: HiOutlineAcademicCap },
  { id: 'HR Questions', label: 'Behavioral & Leadership Principles', icon: HiOutlineClipboardList },
];

const difficultyLevels = [
  { id: 'EASY', label: 'Easy', desc: 'Foundational entry-level depth' },
  { id: 'MEDIUM', label: 'Medium', desc: 'Mid-level 1-3 years experience' },
  { id: 'HARD', label: 'Hard', desc: 'Senior / staff depth and tradeoffs' },
];

const roleTheme = {
  'SDE': { box: 'bg-blue-50 border-blue-200/80 text-blue-600', active: 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-500/20', check: 'bg-blue-600' },
  'Full Stack': { box: 'bg-indigo-50 border-indigo-200/80 text-indigo-600', active: 'border-indigo-600 bg-indigo-50/40 ring-1 ring-indigo-500/20', check: 'bg-indigo-600' },
  'Backend': { box: 'bg-emerald-50 border-emerald-200/80 text-emerald-600', active: 'border-emerald-600 bg-emerald-50/40 ring-1 ring-emerald-500/20', check: 'bg-emerald-600' },
  'Data Engineer': { box: 'bg-amber-50 border-amber-200/80 text-amber-600', active: 'border-amber-600 bg-amber-50/40 ring-1 ring-amber-500/20', check: 'bg-amber-600' },
  'RESUME': { box: 'bg-purple-50 border-purple-200/80 text-purple-600', active: 'border-purple-600 bg-purple-50/40 ring-1 ring-purple-500/20', check: 'bg-purple-600' },
};

const difficultyColors = {
  EASY: { unselected: 'hover:border-emerald-300 hover:bg-emerald-50/20 text-slate-700', selected: 'border-emerald-600 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500/20 font-semibold' },
  MEDIUM: { unselected: 'hover:border-amber-300 hover:bg-amber-50/20 text-slate-700', selected: 'border-amber-600 bg-amber-50 text-amber-900 ring-1 ring-amber-500/20 font-semibold' },
  HARD: { unselected: 'hover:border-rose-300 hover:bg-rose-50/20 text-slate-700', selected: 'border-rose-600 bg-rose-50 text-rose-900 ring-1 ring-rose-500/20 font-semibold' },
};

export default function InterviewPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('roles');
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('MEDIUM');
  const [questionCount, setQuestionCount] = useState(5);
  const [scheduleLater, setScheduleLater] = useState(false);
  const [scheduledDateTime, setScheduledDateTime] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setSelectedRole('');
    if (errors.role) setErrors(prev => ({ ...prev, role: null }));
  };

  const handleStartInterview = async () => {
    const newErrors = {};

    if (!selectedRole) {
      newErrors.role = 'Please select a job role or discipline track to proceed.';
    }

    if (scheduleLater) {
      if (!scheduledDateTime) {
        newErrors.scheduledDateTime = 'Please choose a valid date and time for the scheduled session.';
      } else if (!validateFutureDate(scheduledDateTime)) {
        newErrors.scheduledDateTime = 'Scheduled session time must be set in the future.';
      }
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error(Object.values(newErrors)[0]);
      return;
    }
    setErrors({});

    setLoading(true);
    try {
      if (scheduleLater) {
        const localISOString = new Date(scheduledDateTime).toISOString().slice(0, 19);
        await api.post(`/interviews/schedule?scheduledAt=${localISOString}`, {
          jobRole: selectedRole,
          difficulty: selectedDifficulty,
          mode: 'BOTH',
          questionCount,
        });

        toast.success('Interview scheduled successfully');
        navigate('/dashboard');
      } else {
        const response = await api.post('/interviews/start', {
          jobRole: selectedRole,
          difficulty: selectedDifficulty,
          mode: 'BOTH',
          questionCount,
        });

        toast.success('Interview session initialized');
        navigate(`/interviews/${response.data.id}/session`);
      }
    } catch (err) {
      const message = err.response?.data?.message || 'Failed to initialize interview';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppLayout>
      <div className="max-w-6xl mx-auto space-y-6">
        
        {/* Page Header */}
        <div className="pb-2 border-b border-slate-200/80">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
              SESSION CONFIGURATION
            </span>
          </div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Configure Interview Session
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a target engineering track or core discipline to calibrate the adaptive assessment.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          
          {/* Left Column: Form Controls */}
          <div className="lg:col-span-8 space-y-5">
            
            {/* Topic / Role Selection Card */}
            <div className="bg-white border border-slate-200/90 rounded-md p-5 shadow-xs space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Assessment Track</h2>
                  <p className="text-xs text-slate-500">Target a comprehensive role track or a specific technical module</p>
                </div>
                
                {/* Segmented Tab Switcher */}
                <div className="bg-slate-100 p-0.5 rounded-md flex items-center border border-slate-200 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleTabChange('roles')}
                    className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                      activeTab === 'roles'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Role tracks
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabChange('subjects')}
                    className={`px-3 py-1 rounded text-xs font-medium transition-colors ${
                      activeTab === 'subjects'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Disciplines &amp; tech
                  </button>
                </div>
              </div>

              {activeTab === 'roles' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {jobRoles.map(({ id, label, desc, icon: Icon }) => {
                    const isSelected = selectedRole === id;
                    const theme = roleTheme[id] || { box: 'bg-slate-100 text-slate-700', active: 'border-slate-900 bg-slate-50', check: 'bg-slate-900' };
                    return (
                      <button
                        key={id}
                        id={`role-${id.replace(/\s+/g, '-')}`}
                        onClick={() => {
                          setSelectedRole(id);
                          if (errors.role) setErrors(prev => ({ ...prev, role: null }));
                        }}
                        className={`flex items-start gap-3 p-3.5 rounded-lg border text-left transition-all ${
                          isSelected
                            ? `${theme.active} shadow-xs`
                            : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                        }`}
                      >
                        <div className={`p-2 rounded-lg border ${
                          isSelected ? `${theme.check} text-white border-transparent shadow-xs` : theme.box
                        } flex-shrink-0 transition-all`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-900">
                            {label}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2 leading-relaxed">
                            {desc}
                          </p>
                        </div>
                        {isSelected && (
                          <div className={`w-4 h-4 rounded-full ${theme.check} text-white flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs`}>
                            <HiOutlineCheck className="w-2.5 h-2.5" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {subjects.map(({ id, label, icon: Icon }) => {
                    const isSelected = selectedRole === id;
                    return (
                      <button
                        key={id}
                        id={`subject-${id.replace(/\s+/g, '-')}`}
                        onClick={() => {
                          setSelectedRole(id);
                          if (errors.role) setErrors(prev => ({ ...prev, role: null }));
                        }}
                        className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-left transition-all ${
                          isSelected
                            ? 'border-blue-600 bg-blue-50/40 ring-1 ring-blue-500/20 shadow-xs'
                            : 'border-slate-200 bg-white hover:border-blue-200 hover:bg-blue-50/20'
                        }`}
                      >
                        <div className={`p-1.5 rounded-md border ${
                          isSelected ? 'border-blue-600 bg-blue-600 text-white' : 'border-blue-100 bg-blue-50 text-blue-600'
                        } flex-shrink-0`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-xs font-medium text-slate-800 flex-1 truncate">
                          {label}
                        </span>
                        {isSelected && (
                          <div className="w-3.5 h-3.5 rounded-full bg-blue-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                            <HiOutlineCheck className="w-2.5 h-2.5" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {errors.role && (
                <div className="p-2.5 rounded border border-rose-200 bg-rose-50/60 flex items-center gap-2 text-rose-700 text-xs">
                  <HiOutlineExclamationCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                  <span>{errors.role}</span>
                </div>
              )}
            </div>

            {/* Difficulty Level Card */}
            <div className="bg-white border border-slate-200/90 rounded-xl p-5 shadow-xs space-y-3">
              <div className="border-b border-slate-100 pb-2.5">
                <h2 className="text-sm font-semibold text-slate-900">Difficulty Tier</h2>
                <p className="text-xs text-slate-500">Tune depth to target junior, mid-level, or senior benchmarks</p>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                {difficultyLevels.map(({ id, label, desc }) => {
                  const isSelected = selectedDifficulty === id;
                  const diffTheme = difficultyColors[id] || { selected: 'border-slate-900 bg-slate-50 text-slate-900', unselected: 'border-slate-200 bg-white text-slate-700' };
                  return (
                    <button
                      key={id}
                      id={`difficulty-${id}`}
                      onClick={() => setSelectedDifficulty(id)}
                      className={`p-3 rounded-lg border text-center transition-all ${
                        isSelected
                          ? `${diffTheme.selected} shadow-xs`
                          : `border-slate-200 bg-white ${diffTheme.unselected}`
                      }`}
                    >
                      <p className="text-xs font-semibold">
                        {label}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-0.5 hidden sm:block">
                        {desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question Count & Scheduling */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              
              {/* Question Count */}
              <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs space-y-2.5">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900">Question Quantity</h3>
                  <p className="text-[11px] text-slate-500">Number of prompts per session</p>
                </div>
                <div className="flex items-center gap-1.5">
                  {[3, 5, 10, 15].map((count) => (
                    <button
                      key={count}
                      id={`count-${count}`}
                      onClick={() => setQuestionCount(count)}
                      className={`flex-1 py-1.5 rounded-md border text-xs font-mono transition-all ${
                        questionCount === count
                          ? 'border-blue-600 bg-blue-600 text-white font-semibold shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/30'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>

              {/* Schedule Later */}
              <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900">Schedule Ahead</h3>
                    <p className="text-[11px] text-slate-500">Save session for later date</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={scheduleLater}
                    onChange={(e) => setScheduleLater(e.target.checked)}
                    className="rounded border-slate-300 text-slate-900 focus:ring-0 w-4 h-4"
                  />
                </div>

                {scheduleLater && (
                  <div className="pt-1">
                    <input
                      id="schedule-time"
                      type="datetime-local"
                      value={scheduledDateTime}
                      min={new Date().toISOString().slice(0, 16)}
                      onChange={(e) => {
                        setScheduledDateTime(e.target.value);
                        if (errors.scheduledDateTime) setErrors(prev => ({ ...prev, scheduledDateTime: null }));
                      }}
                      aria-invalid={!!errors.scheduledDateTime}
                      className={`w-full px-2.5 py-1.5 rounded border text-xs focus:outline-none font-mono ${
                        errors.scheduledDateTime
                          ? 'border-rose-300 bg-rose-50/30 text-rose-900 focus:border-rose-400'
                          : 'border-slate-200 text-slate-800 focus:border-slate-400'
                      }`}
                    />
                    {errors.scheduledDateTime && (
                      <p className="text-[11px] text-rose-600 flex items-center gap-1 mt-1 font-medium">
                        <HiOutlineExclamationCircle className="w-3.5 h-3.5 flex-shrink-0" />
                        <span>{errors.scheduledDateTime}</span>
                      </p>
                    )}
                  </div>
                )}
              </div>

            </div>

          </div>

          {/* Right Column: Session Summary Card */}
          <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-3">
            <div className="bg-white border border-slate-200/90 rounded-md p-4 shadow-xs space-y-4">
              <div className="border-b border-slate-100 pb-2.5">
                <h3 className="text-xs font-semibold text-slate-900">Configuration Summary</h3>
                <p className="text-[11px] text-slate-500">Confirm parameters prior to stage initialization</p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-500">Target track</span>
                  <span className="font-medium text-slate-900 text-right truncate max-w-[160px]">
                    {jobRoles.find(r => r.id === selectedRole)?.label ||
                     subjects.find(s => s.id === selectedRole)?.label ||
                     'None selected'}
                  </span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-500">Difficulty</span>
                  <span className="font-mono text-slate-900 uppercase">
                    {selectedDifficulty}
                  </span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-500">Inquiry mode</span>
                  <span className="text-slate-900">Voice + Code/Text</span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-500">Questions</span>
                  <span className="font-mono text-slate-900">{questionCount} prompts</span>
                </div>

                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span className="text-slate-500">Estimated duration</span>
                  <div className="flex items-center gap-1 font-mono text-slate-900">
                    <HiOutlineClock className="w-3.5 h-3.5 text-slate-400" />
                    <span>~{questionCount * 3} min</span>
                  </div>
                </div>

                {scheduleLater && scheduledDateTime && (
                  <div className="flex flex-col gap-0.5 py-1 border-b border-slate-100">
                    <span className="text-slate-500">Scheduled time</span>
                    <div className="flex items-center gap-1 font-mono text-xs text-slate-900">
                      <HiOutlineCalendar className="w-3.5 h-3.5 text-slate-400" />
                      <span>{new Date(scheduledDateTime).toLocaleString()}</span>
                    </div>
                  </div>
                )}
              </div>

              <button
                id="start-interview-btn"
                onClick={handleStartInterview}
                disabled={loading}
                aria-invalid={!selectedRole}
                className="btn-primary w-full py-2 flex items-center justify-center gap-1.5 text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>{scheduleLater ? 'Scheduling...' : 'Initializing stage...'}</span>
                  </>
                ) : (
                  <>
                    <span>{scheduleLater ? 'Schedule session' : 'Begin assessment'}</span>
                    <HiOutlineArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              <p className="text-[11px] text-center text-slate-400 font-mono">
                Client camera &amp; microphone requested on entry.
              </p>
            </div>
          </div>

        </div>

      </div>
    </AppLayout>
  );
}
