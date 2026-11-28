import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import api from '../api/axios';
import {
  HiOutlineClipboardList, HiOutlineFilter,
  HiOutlineAcademicCap, HiOutlineClock, HiOutlineChevronRight,
  HiOutlineSparkles, HiOutlineArrowRight
} from 'react-icons/hi';

export default function HistoryPage() {
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRole, setSelectedRole] = useState('');
  const [selectedDifficulty, setSelectedDifficulty] = useState('');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const res = await api.get('/interviews/history');
        setInterviews((res.data || []).filter(i => i.status === 'COMPLETED'));
      } catch (err) {
        console.error('Failed to fetch interview history', err);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const filteredHistory = interviews.filter(i => {
    const matchesRole = selectedRole
      ? i.jobRole?.toLowerCase().includes(selectedRole.toLowerCase())
      : true;
    const matchesDifficulty = selectedDifficulty ? i.difficulty === selectedDifficulty : true;
    return matchesRole && matchesDifficulty;
  });

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header (MeetingIQ Style) */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200/80">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900/5 text-slate-700 text-[11px] font-medium border border-slate-200/90 mb-1.5">
              <HiOutlineSparkles className="w-3 h-3 text-blue-600" />
              <span>AUDIT LOG</span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Interview History &amp; Reports
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Browse previous completed simulations, view score progression, and inspect fine-grained AI feedback.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="px-3 py-1 rounded-full text-xs font-mono font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              {filteredHistory.length} Sessions Logged
            </span>
          </div>
        </div>

        {/* Filter Controls Bento */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-4 shadow-card">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <HiOutlineFilter className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <select
                id="role-filter"
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value)}
                className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-medium focus:bg-white focus:border-slate-400 outline-none transition-all cursor-pointer appearance-none"
              >
                <option value="">All Tracks &amp; Disciplines</option>
                <optgroup label="Core Roles">
                  <option value="Software Engineer">Software Engineer</option>
                  <option value="Full Stack Developer">Full Stack Developer</option>
                  <option value="Backend Developer">Backend Developer</option>
                  <option value="Data Analyst">Data Analyst</option>
                  <option value="DevOps Engineer">DevOps Engineer</option>
                </optgroup>
                <optgroup label="Subjects &amp; Topics">
                  <option value="Java">Java</option>
                  <option value="Python">Python</option>
                  <option value="DSA">DSA</option>
                  <option value="DBMS">Database / SQL</option>
                  <option value="Operating Systems">Operating Systems</option>
                  <option value="Computer Networks">Computer Networks</option>
                  <option value="System Design">System Design</option>
                  <option value="Spring Boot">Spring Boot</option>
                  <option value="React">React</option>
                  <option value="HR">HR / Behavioral</option>
                </optgroup>
              </select>
            </div>

            <div className="w-full sm:w-52">
              <select
                id="difficulty-filter"
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 font-medium focus:bg-white focus:border-slate-400 outline-none transition-all cursor-pointer appearance-none"
              >
                <option value="">All Difficulties</option>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </select>
            </div>
          </div>
        </div>

        {/* List of Sessions */}
        <div className="space-y-3">
          {loading ? (
            <div className="flex items-center justify-center py-20 bg-white rounded-2xl border border-slate-200/90 shadow-card">
              <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : filteredHistory.length === 0 ? (
            <div className="bg-white border border-slate-200/90 rounded-2xl p-12 text-center shadow-card space-y-3">
              <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                <HiOutlineClipboardList className="w-6 h-6" />
              </div>
              <h3 className="text-base font-semibold text-slate-900">No interview records located</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No past sessions matched your selected filters. Start a new simulation to generate your first debrief.
              </p>
              <button
                onClick={() => navigate('/interviews')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-card hover:shadow-card-hover transition-all"
              >
                <span>Start New Interview</span>
                <HiOutlineArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            filteredHistory.map((item) => (
              <div
                key={item.id}
                onClick={() => navigate(`/interviews/${item.id}/results`)}
                className="bg-white border border-slate-200/90 rounded-2xl p-5 hover:border-slate-300 hover:shadow-card-hover transition-all cursor-pointer flex items-center justify-between gap-4 shadow-card"
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center flex-shrink-0 border border-slate-200/80">
                    <HiOutlineAcademicCap className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900 truncate">
                      {item.jobRole || 'Mock Interview Simulation'}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase border ${
                        item.difficulty === 'EASY'
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                          : item.difficulty === 'MEDIUM'
                          ? 'bg-amber-50 border-amber-200 text-amber-800'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}>
                        {item.difficulty || 'MEDIUM'}
                      </span>
                      <span className="text-slate-300">•</span>
                      <span className="text-[11px] text-slate-400 font-mono flex items-center gap-1">
                        <HiOutlineClock className="w-3.5 h-3.5 text-slate-400" />
                        {formatDate(item.completedAt || item.startedAt)}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-4 flex-shrink-0">
                  <div className="text-right">
                    {item.overallScore != null ? (
                      <div>
                        <p className={`text-xl font-mono font-bold leading-none ${
                          item.overallScore >= 8 ? 'text-emerald-600' :
                          item.overallScore >= 6 ? 'text-blue-600' :
                          item.overallScore >= 4 ? 'text-amber-600' : 'text-rose-600'
                        }`}>
                          {item.overallScore.toFixed(1)}<span className="text-[11px] font-normal text-slate-400">/10</span>
                        </p>
                        <p className="text-[10px] text-slate-400 mt-0.5 font-mono">Composite Score</p>
                      </div>
                    ) : (
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-mono bg-slate-100 text-slate-600">
                        Processing
                      </span>
                    )}
                  </div>
                  <HiOutlineChevronRight className="w-4 h-4 text-slate-400" />
                </div>
              </div>
            ))
          )}
        </div>

      </div>
    </AppLayout>
  );
}
