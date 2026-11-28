import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import AppLayout from '../components/layout/AppLayout';
import toast from 'react-hot-toast';
import {
  HiOutlineChevronDown, HiOutlineClipboardList,
  HiOutlineClock, HiOutlineLightningBolt,
  HiOutlineCheckCircle, HiOutlineAcademicCap, HiOutlineArrowRight,
  HiOutlineTrendingUp, HiOutlineRefresh, HiOutlineExclamation,
  HiOutlineSparkles, HiOutlineCheck
} from 'react-icons/hi';

function CleanScoreDial({ score, size = 130, strokeWidth = 7 }) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const [offset, setOffset] = useState(circumference);

  useEffect(() => {
    const timer = setTimeout(() => {
      const progress = ((score || 0) / 10) * circumference;
      setOffset(circumference - progress);
    }, 150);
    return () => clearTimeout(timer);
  }, [score, circumference]);

  const strokeColor =
    score >= 8 ? '#0f172a' :
    score >= 6 ? '#2563eb' :
    score >= 4 ? '#b45309' : '#dc2626';

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="#f1f5f9"
          strokeWidth={strokeWidth}
          fill="none"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-700 ease-out"
        />
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-3xl font-bold font-mono tracking-tight text-slate-900 tabular-nums">
          {score?.toFixed(1) || '0.0'}
        </span>
        <span className="text-[11px] font-mono text-slate-400 font-medium">/ 10</span>
      </div>
    </div>
  );
}

export default function InterviewResultsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    const loadResults = async () => {
      try {
        const res = await api.get(`/interviews/${id}/results`);
        setResults(res.data);
      } catch (err) {
        toast.error('Failed to load interview results');
        navigate('/interviews');
      } finally {
        setLoading(false);
      }
    };
    loadResults();
  }, [id, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFC]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <p className="text-slate-600 text-xs font-medium">Aggregating interview feedback & scores...</p>
        </div>
      </div>
    );
  }

  const questions = results?.questionResults || results?.questions || [];
  const overallScore = results?.overallScore || 0;
  const totalQuestions = questions.length;
  const avgScore = totalQuestions > 0
    ? (questions.reduce((sum, q) => sum + (q.feedback?.overallScore || 0), 0) / totalQuestions).toFixed(1)
    : '0.0';

  const formatTime = (seconds) => {
    if (!seconds) return '--';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s}s`;
  };

  return (
    <AppLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        
        {/* Header (MeetingIQ Style) */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-3 border-b border-slate-200/80">
          <div>
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900/5 text-slate-700 text-[11px] font-medium border border-slate-200/90">
                <HiOutlineSparkles className="w-3 h-3 text-blue-600" />
                EVALUATION DOSSIER
              </span>
              <span className="text-[11px] font-mono text-slate-600 px-2.5 py-0.5 rounded-full bg-slate-100 border border-slate-200">
                {results?.jobRole || 'General'}
              </span>
              {results?.difficulty && (
                <span className="text-[11px] font-mono text-slate-500 uppercase px-2 py-0.5 rounded-full bg-slate-50 border border-slate-200">
                  {results.difficulty}
                </span>
              )}
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
              Interview Evaluation &amp; Rubric Report
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => navigate('/interviews')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-card hover:shadow-card-hover transition-all"
            >
              <HiOutlineRefresh className="w-3.5 h-3.5" />
              <span>New Session</span>
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200/90 shadow-xs transition-all hover:border-slate-300"
            >
              <span>Dashboard</span>
              <HiOutlineArrowRight className="w-3.5 h-3.5 text-slate-400" />
            </button>
          </div>
        </div>

        {/* Hero Score Bento Card */}
        <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-8 shadow-card">
          <div className="flex flex-col sm:flex-row items-center gap-7">
            <div className="flex-shrink-0">
              <CleanScoreDial score={overallScore} />
            </div>

            <div className="flex-1 text-center sm:text-left space-y-2">
              <div className="inline-flex items-center gap-1.5">
                <span className={`text-xs font-mono font-semibold px-3 py-1 rounded-full border ${
                  overallScore >= 8 
                    ? 'border-emerald-200/90 bg-emerald-50 text-emerald-700' 
                    : overallScore >= 6 
                    ? 'border-blue-200/90 bg-blue-50 text-blue-700' 
                    : overallScore >= 4 
                    ? 'border-amber-200/90 bg-amber-50 text-amber-700' 
                    : 'border-rose-200/90 bg-rose-50 text-rose-700'
                }`}>
                  {overallScore >= 8 ? 'Strong Hire Indicator' :
                   overallScore >= 6 ? 'Competent Performance' :
                   overallScore >= 4 ? 'Needs Targeted Revision' : 'Foundational Level'}
                </span>
              </div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">
                {overallScore >= 8
                  ? 'High technical depth and structured articulation'
                  : overallScore >= 6
                  ? 'Consistent core knowledge with minor trade-off omissions'
                  : 'Key technical concepts require targeted revision'}
              </h2>
              <p className="text-xs text-slate-600 max-w-2xl leading-relaxed">
                {overallScore >= 8
                  ? 'Demonstrated clear mental models, correct complexity bounds, and direct problem decomposition.'
                  : overallScore >= 6
                  ? 'Maintained solid fundamentals. Could improve depth on failure modes, concurrency boundaries, and data partitioning.'
                  : 'Review the detailed item breakdowns below to identify specific gaps in algorithmic reasoning and system design.'}
              </p>
            </div>
          </div>
        </div>

        {/* Summary Metric Bento Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            { label: 'Completed questions', value: totalQuestions, icon: HiOutlineClipboardList, hint: 'Total reviewed' },
            { label: 'Mean question score', value: `${avgScore} / 10`, icon: HiOutlineTrendingUp, hint: 'Rubric average' },
            { label: 'Total active time', value: formatTime(results?.totalTimeTaken || results?.timeTakenSeconds), icon: HiOutlineClock, hint: 'Runtime duration' },
            { label: 'Calibrated track', value: results?.difficulty || 'Medium', icon: HiOutlineLightningBolt, hint: 'Target tier' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-card hover:shadow-card-hover transition-all">
              <div className="flex items-center justify-between text-slate-400 mb-2">
                <span className="text-xs font-medium text-slate-600">{stat.label}</span>
                <div className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center text-slate-600">
                  <stat.icon className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-xl font-mono font-bold text-slate-900 tabular-nums">{stat.value}</p>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">{stat.hint}</p>
            </div>
          ))}
        </div>

        {/* Question-by-Question Accordion (MeetingIQ Bento) */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <HiOutlineAcademicCap className="w-4 h-4 text-slate-700" />
              Question-by-Question Rubric Breakdown
            </h2>
            <span className="text-xs text-slate-500 font-mono bg-slate-100 px-2.5 py-1 rounded-full border border-slate-200">
              {questions.length} items evaluated
            </span>
          </div>

          <div className="space-y-3">
            {questions.map((q, index) => {
              const fb = q.feedback || {};
              const isExpanded = expandedId === index;
              const qScore = fb.overallScore || 0;

              return (
                <div
                  key={index}
                  className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-card transition-all"
                >
                  {/* Trigger */}
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : index)}
                    className="w-full flex items-start gap-4 p-5 text-left focus:outline-none hover:bg-slate-50/60 transition-colors"
                  >
                    <div className="w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 font-mono font-bold text-xs border border-slate-200 bg-slate-100 text-slate-900 tabular-nums shadow-xs">
                      {qScore.toFixed(1)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-mono text-xs text-slate-400 font-medium">
                          Q{String(index + 1).padStart(2, '0')}
                        </span>
                        {(q.category || q.question?.category?.name) && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-slate-100 border border-slate-200 text-slate-600 font-medium">
                            {q.category || q.question?.category?.name}
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-slate-900 leading-snug">
                        {q.questionText || q.question?.questionText || `Question ${index + 1}`}
                      </p>
                    </div>

                    <HiOutlineChevronDown
                      className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform duration-200 mt-1.5 ${
                        isExpanded ? 'rotate-180 text-slate-900' : ''
                      }`}
                    />
                  </button>

                  {/* Expanded Content */}
                  {isExpanded && (
                    <div className="px-5 pb-5 space-y-4 border-t border-slate-100 pt-4 bg-slate-50/30">
                      
                      {/* Candidate Answer */}
                      {q.answerText && (
                        <div className="p-4 rounded-xl border border-slate-200/80 bg-white shadow-xs">
                          <p className="text-[11px] font-mono font-medium text-slate-400 mb-1.5">
                            SUBMITTED TRANSCRIPT
                          </p>
                          <p className="text-xs font-mono text-slate-800 leading-relaxed whitespace-pre-wrap">
                            {q.answerText}
                          </p>
                        </div>
                      )}

                      {/* 4-Axis Score Breakdown */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                        {[
                          { label: 'Technical Accuracy', score: fb.technicalAccuracy },
                          { label: 'Completeness', score: fb.completeness },
                          { label: 'Communication Clarity', score: fb.communication },
                          { label: 'Relevance to Prompt', score: fb.relevance },
                        ].map(({ label, score }) => (
                          <div key={label} className="p-3 rounded-xl border border-slate-200/80 bg-white text-center shadow-xs">
                            <p className="text-base font-mono font-bold text-slate-900 tabular-nums">
                              {score || 0}<span className="text-xs font-normal text-slate-400">/10</span>
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5 font-medium">{label}</p>
                          </div>
                        ))}
                      </div>

                      {/* Strengths & Weaknesses */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {fb.strengths && (
                          <div className="p-4 rounded-xl border border-emerald-200/80 bg-emerald-50/40 text-slate-800 shadow-xs">
                            <h4 className="text-[11px] font-mono text-emerald-800 font-semibold mb-1.5 flex items-center gap-1.5">
                              <HiOutlineCheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                              Demonstrated Strengths
                            </h4>
                            <p className="text-xs text-slate-700 leading-relaxed">{fb.strengths}</p>
                          </div>
                        )}
                        {fb.weaknesses && (
                          <div className="p-4 rounded-xl border border-amber-200/80 bg-amber-50/40 text-slate-800 shadow-xs">
                            <h4 className="text-[11px] font-mono text-amber-800 font-semibold mb-1.5 flex items-center gap-1.5">
                              <HiOutlineExclamation className="w-3.5 h-3.5 text-amber-600" />
                              Omissions &amp; Knowledge Gaps
                            </h4>
                            <p className="text-xs text-slate-700 leading-relaxed">{fb.weaknesses}</p>
                          </div>
                        )}
                      </div>

                      {fb.improvements && (
                        <div className="p-4 rounded-xl border border-blue-200/80 bg-blue-50/40 text-slate-800 shadow-xs">
                          <h4 className="text-[11px] font-mono text-blue-800 font-semibold mb-1.5 flex items-center gap-1.5">
                            <HiOutlineLightningBolt className="w-3.5 h-3.5 text-blue-600" />
                            Suggested Strategy &amp; Model Benchmark
                          </h4>
                          <p className="text-xs text-slate-700 leading-relaxed">{fb.improvements}</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

      </div>
    </AppLayout>
  );
}
