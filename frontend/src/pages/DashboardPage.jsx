import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import api from '../api/axios';
import {
  HiOutlineLightningBolt, HiOutlineClipboardList,
  HiOutlineArrowRight, HiOutlineClock, HiOutlineCalendar,
  HiOutlineCheck, HiOutlineDocumentText
} from 'react-icons/hi';

const difficultyBadgeClass = {
  EASY: 'badge-success',
  MEDIUM: 'badge-warning',
  HARD: 'badge-danger',
};

export default function DashboardPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [interviews, setInterviews] = useState([]);
  const [resumeSkills, setResumeSkills] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const historyRes = await api.get('/interviews/history');
        setInterviews(historyRes.data || []);
      } catch {
        // No interview history
      }

      try {
        const resumeRes = await api.get('/resumes/latest');
        const skills = resumeRes.data?.skills || resumeRes.data?.extractedSkills || [];
        setResumeSkills(Array.isArray(skills) ? skills : []);
      } catch {
        // No resume uploaded
      }

      setLoading(false);
    };
    fetchData();
  }, []);

  const scheduledInterviews = interviews.filter(i => i.status === 'SCHEDULED');
  const completedInterviews = interviews.filter(i => i.status === 'COMPLETED');

  const totalInterviews = completedInterviews.length;
  const avgScore = totalInterviews > 0
    ? (completedInterviews.reduce((sum, i) => sum + (i.overallScore || 0), 0) / totalInterviews).toFixed(1)
    : '--';
  const skillsCount = resumeSkills.length;

  const stats = [
    { label: 'Completed sessions', value: totalInterviews.toString(), change: totalInterviews > 0 ? `${totalInterviews} recorded` : 'No sessions recorded', type: 'blue', icon: HiOutlineClipboardList },
    { label: 'Average benchmark', value: avgScore === '--' ? '--' : `${avgScore} / 10`, change: avgScore === '--' ? 'Unrated' : 'Calibrated mean score', type: 'emerald', icon: HiOutlineLightningBolt },
    { label: 'Indexed CV skills', value: skillsCount.toString(), change: skillsCount > 0 ? 'Verified skill tags' : 'Awaiting CV upload', type: 'violet', icon: HiOutlineDocumentText },
    { label: 'Active practice days', value: `${Math.min(totalInterviews, 7)}`, change: '7-day rolling window', type: 'amber', icon: HiOutlineCalendar },
  ];

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  // Cadence Tracker
  const calculateStreak = () => {
    if (interviews.length === 0) return { currentStreak: 0, maxStreak: 0, weekDays: [] };

    const completedDates = new Set(
      interviews
        .filter(i => i.status === 'COMPLETED')
        .map(i => {
          const date = new Date(i.completedAt || i.startedAt);
          return date.toISOString().split('T')[0];
        })
    );

    let current = 0;
    let max = 0;
    let temp = 0;

    const today = new Date();
    let checkDate = new Date(today);
    let todayStr = today.toISOString().split('T')[0];

    if (completedDates.has(todayStr)) {
      current = 1;
      checkDate.setDate(checkDate.getDate() - 1);
      while (completedDates.has(checkDate.toISOString().split('T')[0])) {
        current++;
        checkDate.setDate(checkDate.getDate() - 1);
      }
    } else {
      checkDate.setDate(checkDate.getDate() - 1);
      let yesterdayStr = checkDate.toISOString().split('T')[0];
      if (completedDates.has(yesterdayStr)) {
        current = 1;
        checkDate.setDate(checkDate.getDate() - 1);
        while (completedDates.has(checkDate.toISOString().split('T')[0])) {
          current++;
          checkDate.setDate(checkDate.getDate() - 1);
        }
      }
    }

    const sortedDates = Array.from(completedDates).sort();
    if (sortedDates.length > 0) {
      temp = 1;
      max = 1;
      for (let i = 1; i < sortedDates.length; i++) {
        const d1 = new Date(sortedDates[i - 1]);
        const d2 = new Date(sortedDates[i]);
        const diffTime = Math.abs(d2 - d1);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 1) {
          temp++;
        } else if (diffDays > 1) {
          temp = 1;
        }
        if (temp > max) max = temp;
      }
    }

    const weekDays = [];
    const labels = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    const currentDay = today.getDay();
    const startOfWeek = new Date(today);

    const distanceToMonday = currentDay === 0 ? 6 : currentDay - 1;
    startOfWeek.setDate(today.getDate() - distanceToMonday);

    for (let i = 0; i < 7; i++) {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      const dStr = d.toISOString().split('T')[0];
      weekDays.push({
        label: labels[i],
        active: completedDates.has(dStr),
        dateStr: dStr
      });
    }

    return { currentStreak: current, maxStreak: Math.max(current, max), weekDays };
  };

  const { currentStreak, maxStreak, weekDays } = calculateStreak();

  return (
    <AppLayout>
      <div className="space-y-6">
        
        {/* View Header: Clear Orientation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-1">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-mono text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/80 font-medium">
                CANDIDATE INTELLIGENCE
              </span>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Candidate Dashboard
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Performance metrics, technical milestones, and active screening tracks.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/resume')}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium text-emerald-800 bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200/80 shadow-xs transition-all"
            >
              <HiOutlineDocumentText className="w-3.5 h-3.5 text-emerald-600" />
              <span>Resume analyzer</span>
            </button>
            <button
              onClick={() => navigate('/interviews')}
              className="btn-primary shadow-xs"
            >
              <HiOutlineLightningBolt className="w-3.5 h-3.5" />
              <span>New assessment</span>
            </button>
          </div>
        </div>

        {/* Differentiated Metric Readouts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {stats.map((stat) => {
            const Icon = stat.icon;
            const cardTheme = {
              blue: { card: 'card-blue', icon: 'bg-blue-100/80 text-blue-600 border-blue-200/80', num: 'text-blue-900', sub: 'text-blue-600/80' },
              emerald: { card: 'card-emerald', icon: 'bg-emerald-100/80 text-emerald-600 border-emerald-200/80', num: 'text-emerald-900', sub: 'text-emerald-600/80' },
              violet: { card: 'card-violet', icon: 'bg-purple-100/80 text-purple-600 border-purple-200/80', num: 'text-purple-900', sub: 'text-purple-600/80' },
              amber: { card: 'card-amber', icon: 'bg-amber-100/80 text-amber-600 border-amber-200/80', num: 'text-amber-900', sub: 'text-amber-600/80' },
            }[stat.type] || { card: 'card', icon: 'bg-slate-100 text-slate-600 border-slate-200', num: 'text-slate-900', sub: 'text-slate-400' };

            return (
              <div
                key={stat.label}
                className={`${cardTheme.card} p-4 flex flex-col justify-between`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-medium text-slate-600">
                    {stat.label}
                  </span>
                  <div className={`w-7 h-7 rounded-md border flex items-center justify-center ${cardTheme.icon}`}>
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div>
                  <div className={`text-2xl font-bold font-mono tabular-nums ${cardTheme.num}`}>
                    {stat.value}
                  </div>
                  <p className={`text-[11px] mt-1 font-mono ${cardTheme.sub}`}>
                    {stat.change}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Practice Cadence Bar */}
        <div className="bg-white border border-slate-200/90 rounded-xl p-4 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg border border-amber-200/80 bg-amber-50 flex items-center justify-center text-amber-600 flex-shrink-0 shadow-xs">
              <HiOutlineCalendar className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-semibold text-slate-900">Weekly Assessment Cadence</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">Regular evaluations calibrate answer structure and pacing.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 md:gap-6 pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-slate-200/80 md:pl-6">
            <div>
              <p className="text-[11px] text-slate-400 font-mono">Current streak</p>
              <p className="text-base font-bold font-mono text-amber-600 tabular-nums">
                {currentStreak} <span className="text-xs font-normal text-slate-500">days</span>
              </p>
            </div>
            <div>
              <p className="text-[11px] text-slate-400 font-mono">Best record</p>
              <p className="text-base font-semibold font-mono text-slate-900 tabular-nums">
                {maxStreak} <span className="text-xs font-normal text-slate-500">days</span>
              </p>
            </div>

            <div className="flex flex-col gap-1">
              <p className="text-[11px] text-slate-400 font-mono">Weekly log</p>
              <div className="flex items-center gap-1">
                {weekDays.map((day, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-0.5">
                    <span className="text-[9px] text-slate-400 font-mono">{day.label}</span>
                    <div
                      className={`w-6 h-6 rounded border flex items-center justify-center text-[10px] font-mono transition-all ${
                        day.active
                          ? 'bg-emerald-600 border-emerald-600 text-white font-semibold shadow-xs'
                          : 'bg-slate-50 border-slate-200 text-slate-400'
                      }`}
                      title={day.active ? `Completed: ${day.dateStr}` : `No session on ${day.dateStr}`}
                    >
                      {day.active ? <HiOutlineCheck className="w-3 h-3" /> : '·'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Scheduled Sessions */}
        {scheduledInterviews.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-xs font-mono text-slate-500 flex items-center gap-1.5">
              <HiOutlineClock className="w-3.5 h-3.5 text-slate-400" />
              SCHEDULED ASSESSMENTS
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {scheduledInterviews.map((session) => (
                <div key={session.id} className="bg-white border border-slate-200/90 rounded-md p-4 shadow-xs flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <h3 className="text-xs font-semibold text-slate-900">{session.jobRole}</h3>
                      <span className={difficultyBadgeClass[session.difficulty] || 'badge-info'}>
                        {session.difficulty}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 font-mono">
                      {formatDateTime(session.scheduledAt)}
                    </p>
                  </div>
                  <button
                    onClick={() => navigate(`/interviews/${session.id}/session`)}
                    className="btn-primary w-full mt-3"
                  >
                    Enter interview session
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Launch & Recent Sessions Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          
          {/* Quick Launch Role Studio */}
          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-md p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Launch Module Assessment</h2>
                <p className="text-xs text-slate-500 mt-0.5">Select a core track to begin technical evaluation.</p>
              </div>
              <span className="text-[11px] font-mono text-slate-500 bg-slate-50 px-2 py-0.5 rounded border border-slate-200">
                15 min
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { role: 'Java', title: 'Core Java', desc: 'OOP, memory, concurrency', border: 'border-l-2 border-l-amber-500 hover:border-amber-300 hover:bg-amber-50/30' },
                { role: 'Backend', title: 'Backend SDE', desc: 'Spring Boot, APIs, SQL', border: 'border-l-2 border-l-emerald-500 hover:border-emerald-300 hover:bg-emerald-50/30' },
                { role: 'System Design', title: 'System Design', desc: 'Scalability, caching, DB', border: 'border-l-2 border-l-indigo-500 hover:border-indigo-300 hover:bg-indigo-50/30' },
                { role: 'SQL', title: 'SQL & Database', desc: 'Queries, indexing, ACID', border: 'border-l-2 border-l-blue-500 hover:border-blue-300 hover:bg-blue-50/30' },
                { role: 'DSA', title: 'Algorithms', desc: 'Trees, graphs, DP', border: 'border-l-2 border-l-purple-500 hover:border-purple-300 hover:bg-purple-50/30' },
                { role: 'RESUME', title: 'Resume Tailored', desc: 'Extracted from uploaded CV', border: 'border-l-2 border-l-rose-500 hover:border-rose-300 hover:bg-rose-50/30' },
              ].map(item => (
                <button
                  key={item.role}
                  onClick={() => navigate('/interviews')}
                  className={`p-3 rounded-lg border border-slate-200 bg-white text-left transition-all shadow-xs ${item.border}`}
                >
                  <p className="text-xs font-semibold text-slate-900">{item.title}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">{item.desc}</p>
                </button>
              ))}
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-slate-200/80">
              <span className="text-xs text-slate-500">250+ seeded technical questions &amp; adaptive generation</span>
              <button
                onClick={() => navigate('/interviews')}
                className="btn-primary"
              >
                <span>All tracks</span>
                <HiOutlineArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Recent History */}
          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-md p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">Recent Completed Tests</h2>
              <button
                onClick={() => navigate('/history')}
                className="text-xs text-slate-600 hover:text-slate-900 transition-colors"
              >
                History →
              </button>
            </div>

            {loading ? (
              <div className="py-8 flex justify-center text-slate-400">
                <div className="w-5 h-5 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : completedInterviews.length === 0 ? (
              <div className="py-8 text-center text-slate-400 space-y-1.5">
                <HiOutlineClipboardList className="w-6 h-6 mx-auto text-slate-300" />
                <p className="text-xs font-medium text-slate-600">No completed sessions</p>
                <p className="text-[11px] text-slate-400">Completed test results and rubrics will appear here.</p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {completedInterviews.slice(0, 4).map((interview) => (
                  <div
                    key={interview.id}
                    onClick={() => navigate(`/interviews/${interview.id}/results`)}
                    className="py-2.5 flex items-center justify-between hover:bg-slate-50/80 px-2 rounded cursor-pointer transition-colors"
                  >
                    <div>
                      <p className="text-xs font-medium text-slate-900">{interview.jobRole}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                        {formatDate(interview.completedAt || interview.startedAt)} · {interview.totalQuestions || 5} questions
                      </p>
                    </div>
                    <div className="text-right">
                      {interview.overallScore != null ? (
                        <span className={`text-xs font-mono font-semibold px-2 py-0.5 rounded border ${
                          interview.overallScore >= 8
                            ? 'border-emerald-200/90 bg-emerald-50 text-emerald-700'
                            : interview.overallScore >= 6
                            ? 'border-blue-200/90 bg-blue-50 text-blue-700'
                            : 'border-amber-200/90 bg-amber-50 text-amber-700'
                        }`}>
                          {interview.overallScore.toFixed(1)} / 10
                        </span>
                      ) : (
                        <span className="badge-neutral text-[10px]">Pending</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

        </div>

      </div>
    </AppLayout>
  );
}
