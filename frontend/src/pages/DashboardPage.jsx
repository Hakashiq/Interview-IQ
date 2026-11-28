import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/layout/AppLayout';
import api from '../api/axios';
import {
  HiOutlineLightningBolt, HiOutlineClipboardList,
  HiOutlineArrowRight, HiOutlineClock, HiOutlineCalendar,
  HiOutlineCheck, HiOutlineDocumentText, HiOutlineSparkles,
  HiOutlineFire, HiOutlineAcademicCap, HiOutlineCode
} from 'react-icons/hi';

const difficultyBadgeClass = {
  EASY: 'bg-emerald-50 text-emerald-700 border-emerald-200/90 font-medium',
  MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200/90 font-medium',
  HARD: 'bg-rose-50 text-rose-700 border-rose-200/90 font-medium',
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
    {
      label: 'Completed sessions',
      value: totalInterviews.toString(),
      change: totalInterviews > 0 ? `${totalInterviews} evaluations logged` : 'No sessions recorded',
      type: 'blue',
      icon: HiOutlineClipboardList
    },
    {
      label: 'Average benchmark',
      value: avgScore === '--' ? '--' : `${avgScore} / 10`,
      change: avgScore === '--' ? 'Awaiting evaluations' : 'Calibrated mean score',
      type: 'emerald',
      icon: HiOutlineLightningBolt
    },
    {
      label: 'Indexed CV skills',
      value: skillsCount.toString(),
      change: skillsCount > 0 ? 'Verified skill attributes' : 'Awaiting CV upload',
      type: 'violet',
      icon: HiOutlineDocumentText
    },
    {
      label: 'Active streak',
      value: `${Math.min(totalInterviews, 7)}`,
      change: '7-day rolling window',
      type: 'amber',
      icon: HiOutlineFire
    },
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
    const labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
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
      <div className="space-y-6 max-w-7xl mx-auto">
        
        {/* View Header: Clean MeetingIQ Orientation */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-slate-900/5 text-slate-700 text-[11px] font-medium border border-slate-200/90 mb-1.5">
              <HiOutlineSparkles className="w-3 h-3 text-blue-600" />
              <span>CANDIDATE INTELLIGENCE</span>
            </div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Welcome back, {user?.name?.split(' ')[0] || 'Candidate'}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Calibrated technical assessment metrics, milestone progress, and interview stages.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => navigate('/resume')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/90 shadow-xs transition-all hover:border-slate-300"
            >
              <HiOutlineDocumentText className="w-3.5 h-3.5 text-slate-500" />
              <span>Resume Scanner</span>
            </button>
            <button
              onClick={() => navigate('/interviews')}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-card hover:shadow-card-hover transition-all"
            >
              <HiOutlineLightningBolt className="w-3.5 h-3.5 text-blue-400" />
              <span>New Assessment</span>
            </button>
          </div>
        </div>

        {/* MeetingIQ Bento Metric Readouts */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {stats.map((stat) => {
            const Icon = stat.icon;
            const cardTheme = {
              blue: { bg: 'bg-blue-50/50', border: 'border-blue-100', icon: 'bg-blue-100 text-blue-700', num: 'text-slate-900', sub: 'text-blue-600' },
              emerald: { bg: 'bg-emerald-50/50', border: 'border-emerald-100', icon: 'bg-emerald-100 text-emerald-700', num: 'text-slate-900', sub: 'text-emerald-600' },
              violet: { bg: 'bg-purple-50/50', border: 'border-purple-100', icon: 'bg-purple-100 text-purple-700', num: 'text-slate-900', sub: 'text-purple-600' },
              amber: { bg: 'bg-amber-50/50', border: 'border-amber-100', icon: 'bg-amber-100 text-amber-700', num: 'text-slate-900', sub: 'text-amber-600' },
            }[stat.type] || { bg: 'bg-white', border: 'border-slate-200', icon: 'bg-slate-100 text-slate-700', num: 'text-slate-900', sub: 'text-slate-500' };

            return (
              <div
                key={stat.label}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-medium text-slate-500">
                    {stat.label}
                  </span>
                  <div className={`w-8 h-8 rounded-xl border border-transparent flex items-center justify-center ${cardTheme.icon}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>
                <div>
                  <div className="text-2xl font-bold font-mono tracking-tight text-slate-900 tabular-nums">
                    {stat.value}
                  </div>
                  <p className={`text-[11px] mt-1 font-mono font-medium ${cardTheme.sub}`}>
                    {stat.change}
                  </p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Weekly Assessment Cadence (MeetingIQ Strip) */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl border border-amber-200/80 bg-amber-50 flex items-center justify-center text-amber-600 flex-shrink-0 shadow-xs">
              <HiOutlineFire className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xs font-semibold text-slate-900">Weekly Practice Cadence</h2>
              <p className="text-[11px] text-slate-500 mt-0.5">Continuous evaluation stabilizes confidence and pacing under pressure.</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-slate-200/80 md:pl-6">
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

            <div className="flex flex-col gap-1.5">
              <p className="text-[11px] text-slate-400 font-mono">Weekly log</p>
              <div className="flex items-center gap-1.5">
                {weekDays.map((day, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-1">
                    <span className="text-[9px] text-slate-400 font-mono">{day.label}</span>
                    <div
                      className={`w-7 h-7 rounded-lg border flex items-center justify-center text-[10px] font-mono transition-all ${
                        day.active
                          ? 'bg-emerald-600 border-emerald-600 text-white font-semibold shadow-xs'
                          : 'bg-slate-50 border-slate-200/80 text-slate-400'
                      }`}
                      title={day.active ? `Completed: ${day.dateStr}` : `No session on ${day.dateStr}`}
                    >
                      {day.active ? <HiOutlineCheck className="w-3.5 h-3.5 stroke-2" /> : '·'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Scheduled Sessions Alert Card */}
        {scheduledInterviews.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-xs font-mono font-medium text-slate-500 flex items-center gap-1.5">
              <HiOutlineClock className="w-3.5 h-3.5 text-blue-600" />
              UPCOMING SCHEDULED ASSESSMENTS
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {scheduledInterviews.map((session) => (
                <div key={session.id} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-card hover:shadow-card-hover transition-all flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        <h3 className="text-sm font-semibold text-slate-900">{session.jobRole}</h3>
                      </div>
                      <span className={`text-[11px] px-2.5 py-0.5 rounded-full border ${difficultyBadgeClass[session.difficulty] || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                        {session.difficulty}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 flex items-center gap-1.5 font-mono">
                      <HiOutlineCalendar className="w-3.5 h-3.5 text-slate-400" />
                      {formatDateTime(session.scheduledAt)}
                    </p>
                  </div>
                  <button
                    onClick={() => navigate(`/interviews/${session.id}/session`)}
                    className="mt-4 w-full py-2.5 px-4 rounded-full text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-xs transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>Enter Live Session</span>
                    <HiOutlineArrowRight className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Quick Launch & Recent Sessions Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          
          {/* Quick Launch Role Studio */}
          <div className="lg:col-span-7 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-card space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Launch Module Assessment</h2>
                <p className="text-xs text-slate-500 mt-0.5">Select a core engineering discipline to begin calibrated testing.</p>
              </div>
              <span className="text-[11px] font-mono text-slate-600 bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
                15 min avg
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {[
                { role: 'Java', title: 'Core Java', desc: 'OOP, JVM internals & concurrency', icon: HiOutlineCode, color: 'text-amber-600 bg-amber-50' },
                { role: 'Backend', title: 'Backend SDE', desc: 'Spring Boot, REST APIs & caching', icon: HiOutlineLightningBolt, color: 'text-emerald-600 bg-emerald-50' },
                { role: 'System Design', title: 'System Design', desc: 'Scalability, partitioning & DB tradeoffs', icon: HiOutlineClipboardList, color: 'text-indigo-600 bg-indigo-50' },
                { role: 'SQL', title: 'SQL & Database', desc: 'Query plans, indexes & ACID guarantees', icon: HiOutlineDocumentText, color: 'text-blue-600 bg-blue-50' },
                { role: 'DSA', title: 'Algorithms', desc: 'Binary search, trees, graphs & DP', icon: HiOutlineAcademicCap, color: 'text-purple-600 bg-purple-50' },
                { role: 'RESUME', title: 'CV Tailored', desc: 'Generated directly from your uploaded resume', icon: HiOutlineSparkles, color: 'text-rose-600 bg-rose-50' },
              ].map(item => {
                const ItemIcon = item.icon;
                return (
                  <button
                    key={item.role}
                    onClick={() => navigate('/interviews')}
                    className="p-3.5 rounded-xl border border-slate-200/80 bg-white hover:bg-slate-50/60 hover:border-slate-300 transition-all text-left group flex flex-col justify-between shadow-xs hover:shadow-card"
                  >
                    <div>
                      <div className={`w-7 h-7 rounded-lg ${item.color} flex items-center justify-center mb-2.5 transition-transform group-hover:scale-105`}>
                        <ItemIcon className="w-3.5 h-3.5" />
                      </div>
                      <p className="text-xs font-semibold text-slate-900 group-hover:text-blue-600 transition-colors">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-slate-500 mt-1 leading-snug line-clamp-2">
                        {item.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-slate-100">
              <span className="text-xs text-slate-500">500+ calibrated technical benchmarks &amp; live rubric scoring</span>
              <button
                onClick={() => navigate('/interviews')}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-all shadow-xs"
              >
                <span>Browse all tracks</span>
                <HiOutlineArrowRight className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Recent History Bento */}
          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl p-6 shadow-card space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Recent Completed Tests</h2>
                <p className="text-xs text-slate-500 mt-0.5">Calibrated scorecards and feedback.</p>
              </div>
              <button
                onClick={() => navigate('/history')}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors"
              >
                View all →
              </button>
            </div>

            {loading ? (
              <div className="py-12 flex justify-center text-slate-400">
                <div className="w-6 h-6 border-2 border-slate-400 border-t-transparent rounded-full animate-spin" />
              </div>
            ) : completedInterviews.length === 0 ? (
              <div className="py-10 text-center text-slate-400 space-y-2">
                <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center mx-auto text-slate-400">
                  <HiOutlineClipboardList className="w-5 h-5" />
                </div>
                <p className="text-xs font-medium text-slate-700">No completed sessions yet</p>
                <p className="text-[11px] text-slate-400 max-w-xs mx-auto">
                  Complete your first interview to view your five-pillar rubric scores and transcript analysis.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {completedInterviews.slice(0, 4).map((interview) => (
                  <div
                    key={interview.id}
                    onClick={() => navigate(`/interviews/${interview.id}/results`)}
                    className="py-3 flex items-center justify-between hover:bg-slate-50/80 px-2 rounded-xl cursor-pointer transition-colors"
                  >
                    <div>
                      <p className="text-xs font-semibold text-slate-900">{interview.jobRole}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
                        {formatDate(interview.completedAt || interview.startedAt)} · {interview.totalQuestions || 5} questions
                      </p>
                    </div>
                    <div className="text-right">
                      {interview.overallScore != null ? (
                        <span className={`inline-flex items-center gap-1 text-xs font-mono font-semibold px-2.5 py-1 rounded-full border ${
                          interview.overallScore >= 8
                            ? 'border-emerald-200/90 bg-emerald-50 text-emerald-700'
                            : interview.overallScore >= 6
                            ? 'border-blue-200/90 bg-blue-50 text-blue-700'
                            : 'border-amber-200/90 bg-amber-50 text-amber-700'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${
                            interview.overallScore >= 8 ? 'bg-emerald-500' : interview.overallScore >= 6 ? 'bg-blue-500' : 'bg-amber-500'
                          }`} />
                          {interview.overallScore.toFixed(1)} / 10
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-mono">
                          Pending
                        </span>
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
