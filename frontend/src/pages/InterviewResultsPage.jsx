import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import AppLayout from '../components/layout/AppLayout';
import toast from 'react-hot-toast';
import {
  HiOutlineChevronDown, HiOutlineClipboardList,
  HiOutlineClock, HiOutlineLightningBolt,
  HiOutlineCheckCircle, HiOutlineAcademicCap, HiOutlineArrowRight,
  HiOutlineTrendingUp, HiOutlineRefresh, HiOutlineExclamation
} from 'react-icons/hi';

function CleanScoreDial({ score, size = 120, strokeWidth = 6 }) {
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
          stroke="#e2e8f0"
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
        <span className="text-2xl font-semibold font-mono tracking-tight text-slate-900 tabular-nums">
          {score?.toFixed(1) || '0.0'}
        </span>
        <span className="text-[10px] font-mono text-slate-400">/ 10</span>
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
        
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-slate-200/80">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-[11px] font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                EVALUATION DOSSIER
              </span>
              <span className="text-[11px] font-mono text-slate-600 px-2 py-0.5 rounded border border-slate-200">
                {results?.jobRole || 'General'}
              </span>
              {results?.difficulty && (
                <span className="text-[11px] font-mono text-slate-500 uppercase">
                  {results.difficulty}
                </span>
              )}
            </div>
            <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
              Interview Evaluation &amp; Rubric Report
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => navigate('/interviews')}
              className="btn-primary"
            >
              <HiOutlineRefresh className="w-3.5 h-3.5" />
              <span>New session</span>
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="btn-secondary"
            >
              <span>Dashboard</span>
              <HiOutlineArrowRight className="w-3.5 h-3.5 text-slate-500" />
            </button>
          </div>
        </div>

        {/* Hero Score Card */}
        <div className="bg-white border border-slate-200/90 rounded-md p-6 shadow-xs">
          <div className="flex flex-col sm:flex-row items-center gap-6">
            <div className="flex-shrink-0">
              <CleanScoreDial score={overallScore} />
            </div>

            <div className="flex-1 text-center sm:text-left space-y-1.5">
              <div className="inline-flex items-center gap-1.5">
                <span className="text-xs font-mono font-medium px-2 py-0.5 rounded border border-slate-200 bg-slate-50 text-slate-800">
                  {overallScore >= 8 ? 'Strong hire indicator' :
                   overallScore >= 6 ? 'Competent performance' :
                   overallScore >= 4 ? 'Needs development' : 'Foundational level'}
                </span>
              </div>
              <h2 className="text-lg font-semibold text-slate-900">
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

        {/* Summary Metric Tiles */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { label: 'Completed questions', value: totalQuestions, icon: HiOutlineClipboardList, hint: 'Total reviewed' },
            { label: 'Mean question score', value: `${avgScore} / 10`, icon: HiOutlineTrendingUp, hint: 'Rubric average' },
            { label: 'Total active time', value: formatTime(results?.totalTimeTaken || results?.timeTakenSeconds), icon: HiOutlineClock, hint: 'Runtime duration' },
            { label: 'Calibrated track', value: results?.difficulty || 'Medium', icon: HiOutlineLightningBolt, hint: 'Target level' },
          ].map((stat) => (
            <div key={stat.label} className="bg-white border border-slate-200/90 rounded-md p-4 shadow-xs">
              <div className="flex items-center justify-between text-slate-400 mb-1.5">
                <span className="text-xs font-medium text-slate-600">{stat.label}</span>
                <stat.icon className="w-4 h-4 text-slate-400" />
              </div>
              <p className="text-xl font-mono font-semibold text-slate-900 tabular-nums">{stat.value}</p>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5">{stat.hint}</p>
            </div>
          ))}
        </div>

        {/* Question-by-Question Accordion */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
              <HiOutlineAcademicCap className="w-4 h-4 text-slate-600" />
              Question-by-Question Rubric Breakdown
            </h2>
            <span className="text-xs text-slate-500 font-mono">
              {questions.length} items evaluated
            </span>
          </div>

          <div className="space-y-2">
            {questions.map((q, index) => {
              const fb = q.feedback || {};
              const isExpanded = expandedId === index;
              const qScore = fb.overallScore || 0;

              return (
                <div
                  key={index}
                  className="bg-white border border-slate-200/90 rounded-md overflow-hidden shadow-xs"
                >
                  {/* Trigger */}
                  <button
                    onClick={() => setExpandedId(isExpanded ? null : index)}
                    className="w-full flex items-start gap-3 p-4 text-left focus:outline-none hover:bg-slate-50/60 transition-colors"
                  >
                    <div className="w-9 h-9 rounded flex items-center justify-center flex-shrink-0 font-mono font-medium text-xs border border-slate-200 bg-slate-50 text-slate-800 tabular-nums">
                      {qScore.toFixed(1)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-mono text-xs text-slate-400">
                          Q{String(index + 1).padStart(2, '0')}
                        </span>
                        {(q.category || q.question?.category?.name) && (
                          <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-slate-100 border border-slate-200 text-slate-600">
                            {q.category || q.question?.category?.name}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-slate-900 leading-snug">
                        {q.questionText || q.question?.questionText || `Question ${index + 1}`}
                      </p>
                    </div>

                    <HiOutlineChevronDown
                      className={`w-4 h-4 text-slate-400 flex-shrink-0 transition-transform duration-150 mt-1 ${
                        isExpanded ? 'rotate-180 text-slate-900' : ''
                      }`}
                    />
                  </button>

                  {/* Expanded Content */}
                  {isExpanded && (
                    <div className="px-4 pb-4 space-y-3 border-t border-slate-100 pt-3 bg-slate-50/40">
                      
                      {/* Candidate Answer */}
                      {q.answerText && (
                        <div className="p-3 rounded border border-slate-200 bg-white shadow-xs">
                          <p className="text-[11px] font-mono text-slate-400 mb-1">
                            SUBMITTED TRANSCRIPT
                          </p>
                          <p className="text-xs font-mono text-slate-800 leading-relaxed whitespace-pre-wrap">
                            {q.answerText}
                          </p>
                        </div>
                      )}

                      {/* Score Breakdown */}
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                        {[
                          { label: 'Accuracy', score: fb.technicalAccuracy },
                          { label: 'Completeness', score: fb.completeness },
                          { label: 'Clarity', score: fb.communication },
                          { label: 'Relevance', score: fb.relevance },
                        ].map(({ label, score }) => (
                          <div key={label} className="p-2 rounded border border-slate-200 bg-white text-center">
                            <p className="text-sm font-mono font-semibold text-slate-900 tabular-nums">
                              {score || 0}<span className="text-[10px] font-normal text-slate-400">/10</span>
                            </p>
                            <p className="text-[10px] text-slate-500 mt-0.5">{label}</p>
                          </div>
                        ))}
                      </div>

                      {/* Strengths & Weaknesses */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {fb.strengths && (
                          <div className="p-3 rounded border border-slate-200 bg-white text-slate-800">
                            <h4 className="text-[11px] font-mono text-slate-600 mb-1 flex items-center gap-1.5">
                              <HiOutlineCheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                              Demonstrated strengths
                            </h4>
                            <p className="text-xs text-slate-700 leading-relaxed">{fb.strengths}</p>
                          </div>
                        )}
                        {fb.weaknesses && (
                          <div className="p-3 rounded border border-slate-200 bg-white text-slate-800">
                            <h4 className="text-[11px] font-mono text-slate-600 mb-1 flex items-center gap-1.5">
                              <HiOutlineExclamation className="w-3.5 h-3.5 text-amber-600" />
                              Omissions &amp; gaps
                            </h4>
                            <p className="text-xs text-slate-700 leading-relaxed">{fb.weaknesses}</p>
                          </div>
                        )}
                      </div>

                      {fb.improvements && (
                        <div className="p-3 rounded border border-slate-200 bg-white text-slate-800">
                          <h4 className="text-[11px] font-mono text-slate-600 mb-1 flex items-center gap-1.5">
                            <HiOutlineLightningBolt className="w-3.5 h-3.5 text-blue-600" />
                            Suggested strategy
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
