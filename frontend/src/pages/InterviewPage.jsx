import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import toast from 'react-hot-toast';
import api from '../api/axios';
import {
  HiOutlineAcademicCap, HiOutlineClipboardList, HiOutlineLightningBolt,
  HiOutlineArrowRight, HiOutlineClock,
  HiOutlineChartBar, HiOutlineCode, HiOutlineCalendar, HiOutlineCheck,
  HiOutlineExclamationCircle, HiOutlineSparkles, HiOutlineShieldCheck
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
  { id: 'EASY', label: 'Easy', desc: 'Foundational entry-level depth', color: 'emerald' },
  { id: 'MEDIUM', label: 'Medium', desc: 'Mid-level 1-3 years experience', color: 'blue' },
  { id: 'HARD', label: 'Hard', desc: 'Senior / staff depth and tradeoffs', color: 'purple' },
];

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
      newErrors.role = 'Please select an assessment track to proceed.';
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
        
        {/* Page Header (MeetingIQ Style) */}
        <div className="pb-3 border-b border-slate-200/80">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900/5 text-slate-700 text-[11px] font-medium border border-slate-200/90 mb-1.5">
            <HiOutlineSparkles className="w-3 h-3 text-blue-600" />
            <span>SESSION CONFIGURATION</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Configure Interview Assessment
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Select a target engineering track, difficulty tier, and inquiry mode to calibrate your assessment.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Form Controls */}
          <div className="lg:col-span-8 space-y-5">
            
            {/* Topic / Role Selection Card */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-card space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">Target Assessment Track</h2>
                  <p className="text-xs text-slate-500 mt-0.5">Select a comprehensive career track or focus on a specific technical subject</p>
                </div>
                
                {/* Segmented Pill Switcher */}
                <div className="bg-slate-100 p-1 rounded-full flex items-center border border-slate-200/80 self-start sm:self-center">
                  <button
                    type="button"
                    onClick={() => handleTabChange('roles')}
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-all ${
                      activeTab === 'roles'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Role Tracks
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabChange('subjects')}
                    className={`px-3.5 py-1 rounded-full text-xs font-semibold transition-all ${
                      activeTab === 'subjects'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Disciplines &amp; Tech
                  </button>
                </div>
              </div>

              {activeTab === 'roles' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {jobRoles.map(({ id, label, desc, icon: Icon }) => {
                    const isSelected = selectedRole === id;
                    return (
                      <button
                        key={id}
                        id={`role-${id.replace(/\s+/g, '-')}`}
                        onClick={() => {
                          setSelectedRole(id);
                          if (errors.role) setErrors(prev => ({ ...prev, role: null }));
                        }}
                        className={`flex items-start gap-3.5 p-4 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'border-slate-900 bg-slate-900/5 ring-1 ring-slate-900 shadow-xs'
                            : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/60 shadow-xs'
                        }`}
                      >
                        <div className={`p-2 rounded-lg border flex-shrink-0 transition-all ${
                          isSelected 
                            ? 'bg-slate-900 text-white border-slate-900' 
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-semibold text-slate-900">
                            {label}
                          </p>
                          <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                            {desc}
                          </p>
                        </div>
                        {isSelected && (
                          <div className="w-4 h-4 rounded-full bg-slate-900 text-white flex items-center justify-center flex-shrink-0 mt-0.5 shadow-xs">
                            <HiOutlineCheck className="w-2.5 h-2.5 stroke-2" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                        className={`flex items-center gap-3 p-3 rounded-xl border text-left transition-all ${
                          isSelected
                            ? 'border-slate-900 bg-slate-900/5 ring-1 ring-slate-900 shadow-xs'
                            : 'border-slate-200/80 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                        }`}
                      >
                        <div className={`p-1.5 rounded-lg border flex-shrink-0 ${
                          isSelected ? 'border-slate-900 bg-slate-900 text-white' : 'border-slate-200 bg-slate-100 text-slate-700'
                        }`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <span className="text-xs font-medium text-slate-800 flex-1 truncate">
                          {label}
                        </span>
                        {isSelected && (
                          <div className="w-3.5 h-3.5 rounded-full bg-slate-900 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                            <HiOutlineCheck className="w-2 h-2 stroke-2" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {errors.role && (
                <div className="p-3 rounded-xl border border-rose-200 bg-rose-50/70 flex items-center gap-2 text-rose-700 text-xs">
                  <HiOutlineExclamationCircle className="w-4 h-4 flex-shrink-0 text-rose-600" />
                  <span>{errors.role}</span>
                </div>
              )}
            </div>

            {/* Difficulty Level Card */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-card space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-sm font-semibold text-slate-900">Difficulty Tier</h2>
                <p className="text-xs text-slate-500 mt-0.5">Tune assessment depth to target entry-level, mid-level, or staff benchmarks</p>
              </div>

              <div className="grid grid-cols-3 gap-3">
                {difficultyLevels.map(({ id, label, desc }) => {
                  const isSelected = selectedDifficulty === id;
                  return (
                    <button
                      key={id}
                      id={`difficulty-${id}`}
                      onClick={() => setSelectedDifficulty(id)}
                      className={`p-4 rounded-xl border text-center transition-all ${
                        isSelected
                          ? 'border-slate-900 bg-slate-900/5 ring-1 ring-slate-900 text-slate-900 shadow-xs font-semibold'
                          : 'border-slate-200/90 bg-white hover:border-slate-300 hover:bg-slate-50/60 text-slate-700'
                      }`}
                    >
                      <p className="text-xs font-semibold">
                        {label}
                      </p>
                      <p className="text-[10px] text-slate-500 mt-1 hidden sm:block font-normal">
                        {desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Question Count & Scheduling */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              
              {/* Question Count */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-card space-y-3">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900">Question Quantity</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">Number of prompts per session</p>
                </div>
                <div className="flex items-center gap-2">
                  {[3, 5, 10, 15].map((count) => (
                    <button
                      key={count}
                      id={`count-${count}`}
                      onClick={() => setQuestionCount(count)}
                      className={`flex-1 py-2 rounded-full border text-xs font-mono font-semibold transition-all ${
                        questionCount === count
                          ? 'border-slate-900 bg-slate-900 text-white shadow-xs'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      {count}
                    </button>
                  ))}
                </div>
              </div>

              {/* Schedule Later */}
              <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-card space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900">Schedule Ahead</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">Save session for a future calendar slot</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={scheduleLater}
                    onChange={(e) => setScheduleLater(e.target.checked)}
                    className="rounded border-slate-300 text-slate-900 focus:ring-0 w-4 h-4 cursor-pointer"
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
                      className={`w-full px-3 py-2 rounded-xl border text-xs focus:outline-none font-mono ${
                        errors.scheduledDateTime
                          ? 'border-rose-300 bg-rose-50/40 text-rose-900 focus:border-rose-400'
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

          {/* Right Column: Session Summary Card (MeetingIQ Sticky Card) */}
          <div className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-card space-y-5">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-semibold text-slate-900">Configuration Summary</h3>
                <p className="text-xs text-slate-500 mt-0.5">Verify session settings prior to stage entry</p>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Target track</span>
                  <span className="font-semibold text-slate-900 text-right truncate max-w-[160px]">
                    {jobRoles.find(r => r.id === selectedRole)?.label ||
                     subjects.find(s => s.id === selectedRole)?.label ||
                     'None selected'}
                  </span>
                </div>

                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Difficulty tier</span>
                  <span className="font-mono font-medium text-slate-900 uppercase">
                    {selectedDifficulty}
                  </span>
                </div>

                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Inquiry mode</span>
                  <span className="text-slate-900 font-medium">Voice + Code/Text</span>
                </div>

                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Questions</span>
                  <span className="font-mono text-slate-900 font-medium">{questionCount} prompts</span>
                </div>

                <div className="flex justify-between items-center py-1.5 border-b border-slate-100">
                  <span className="text-slate-500">Estimated duration</span>
                  <div className="flex items-center gap-1 font-mono font-medium text-slate-900">
                    <HiOutlineClock className="w-3.5 h-3.5 text-slate-400" />
                    <span>~{questionCount * 3} min</span>
                  </div>
                </div>

                {scheduleLater && scheduledDateTime && (
                  <div className="flex flex-col gap-0.5 py-1.5 border-b border-slate-100">
                    <span className="text-slate-500">Scheduled slot</span>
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
                className="w-full py-3 px-5 rounded-full text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-card hover:shadow-card-hover transition-all flex items-center justify-center gap-2 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>{scheduleLater ? 'Scheduling...' : 'Initializing Stage...'}</span>
                  </>
                ) : (
                  <>
                    <span>{scheduleLater ? 'Schedule Session' : 'Begin Assessment'}</span>
                    <HiOutlineArrowRight className="w-3.5 h-3.5" />
                  </>
                )}
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400 font-mono">
                <HiOutlineShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>On-device audio &amp; camera verification</span>
              </div>
            </div>
          </div>

        </div>

      </div>
    </AppLayout>
  );
}
