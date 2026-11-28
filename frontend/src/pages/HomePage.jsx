import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LandingNavbar from '../components/layout/LandingNavbar';
import BrandLogo from '../components/common/BrandLogo';
import {
  HiOutlineVideoCamera, HiOutlineDocumentText, HiOutlineChartBar,
  HiOutlineArrowRight, HiOutlineShieldCheck, HiOutlineChevronDown,
  HiOutlineLockClosed, HiOutlineMenu, HiOutlineX, HiOutlineSparkles,
  HiOutlineCheck, HiOutlineMicrophone, HiOutlineLightningBolt,
  HiOutlineCode, HiOutlineAcademicCap
} from 'react-icons/hi';

export default function HomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState(null);
  const [selectedRoleTab, setSelectedRoleTab] = useState('sde');
  const [previewTab, setPreviewTab] = useState('interview'); // 'interview' | 'rubric' | 'resume'

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const roleTracks = {
    sde: {
      title: 'Software Development Engineer',
      level: 'Mid to Senior L4/L5',
      skills: ['Java 21', 'Data structures', 'System design', 'Concurrency', 'OOP patterns'],
      sampleQuestion: 'Explain the internal bucket expansion mechanism of HashMap in Java. How are hash collisions handled once treeification thresholds are met?',
      metrics: 'Evaluates time complexity, memory allocation trade-offs, and thread safety.'
    },
    backend: {
      title: 'Backend Platform Engineer',
      level: 'Mid-Senior Specialist',
      skills: ['Distributed services', 'Spring Boot 3', 'PostgreSQL', 'Redis', 'Connection pooling'],
      sampleQuestion: 'How does Spring Boot manage transaction propagation across microservice boundaries, and how do you prevent database connection starvation during high-latency calls?',
      metrics: 'Evaluates architectural layering, isolation levels, and idempotency guarantees.'
    },
    fullstack: {
      title: 'Full Stack Engineer',
      level: 'Senior Product Developer',
      skills: ['React 19', 'TypeScript', 'Tailwind CSS', 'REST / WebSockets', 'State boundaries'],
      sampleQuestion: 'Describe how you maintain client-side token refresh cycles in a single-page architecture without dropping in-flight network requests or introducing race conditions.',
      metrics: 'Evaluates component lifecycle, network resilience, and state boundary management.'
    },
    data: {
      title: 'Data & Pipeline Engineer',
      level: 'Senior Data Platform',
      skills: ['SQL optimization', 'Query planning', 'Partitioning', 'Schema normalization', 'Python'],
      sampleQuestion: 'Compare B-Tree and hash indexing performance under high-write workloads, and outline how you inspect slow execution plans in production.',
      metrics: 'Evaluates I/O cost, index fragmentation, and execution bottlenecks.'
    }
  };

  const faqs = [
    {
      q: 'How does the voice interaction operate with zero audio lag?',
      a: 'InterviewIQ runs speech processing entirely within the browser via native Web Speech APIs. Synthesized questions are articulated locally, and candidate answers are transcribed in real time. Only verified text is submitted to the evaluation engine, avoiding multi-megabyte audio round-trips.'
    },
    {
      q: 'Is webcam footage uploaded or stored on your servers?',
      a: 'Never. The proctoring engine executes Google MediaPipe FaceLandmarker via client-side WebAssembly (WASM). Landmark coordinates and gaze vectors are computed directly on your device and instantly discarded. Raw video frames never leave your local browser sandbox.'
    },
    {
      q: 'Can interview sessions target my specific resume?',
      a: 'Yes. The resume parser analyzes PDF and DOCX files to extract technical competencies, project architectures, and tenure. Questions can be calibrated to target gaps or verify claims from your uploaded profile.'
    },
    {
      q: 'What metrics constitute the 5-pillar evaluation?',
      a: 'Every answer is scored against a calibrated reference model on five axes: Technical Accuracy, Completeness, Communication Clarity, Question Relevance, and Confidence. You receive both numerical scores and actionable remediation notes.'
    },
    {
      q: 'How are window blur and tab switching handled?',
      a: 'Integrity checks listen for window blur and document visibility change events during proctored sessions. Allowances are provided for accidental clicks, followed by logged alerts if focus disruptions continue.'
    }
  ];

  return (
    <div className="min-h-screen bg-[#FAFAFC] text-slate-900 selection:bg-slate-900 selection:text-white relative overflow-x-hidden">
      
      {/* Background Architectural Grid & Subtle Ambient Glow */}
      <div className="absolute inset-0 top-0 h-[720px] bg-[radial-gradient(ellipse_80%_50%_at_50%_-20%,rgba(59,130,246,0.08),rgba(255,255,255,0))] pointer-events-none" />
      <div className="absolute inset-0 bg-dot-pattern [background-size:20px_20px] opacity-[0.45] pointer-events-none h-[900px]" />

      {/* Navigation Header with Neural Intelligence Symbol */}
      <LandingNavbar />

      {/* Hero Section - Adapted from MeetingIQ */}
      <section className="relative pt-16 sm:pt-24 pb-16 lg:pb-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto text-center">
        
        {/* Eyebrow Announcement Pill */}
        <div className="inline-flex items-center justify-center mb-6 sm:mb-8">
          <div className="eyebrow-pill group cursor-pointer" onClick={() => navigate('/register')}>
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
            <span className="text-slate-800 font-semibold">Introducing InterviewIQ 2.5</span>
            <span className="text-slate-400">·</span>
            <span className="text-slate-600 group-hover:text-slate-900 transition-colors">On-Device Voice & Proctoring Studio</span>
            <HiOutlineArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:translate-x-0.5 transition-transform" />
          </div>
        </div>

        {/* Display Headline */}
        <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold text-slate-900 tracking-tight max-w-4xl mx-auto leading-[1.08]">
          Master Your Tech Screening With{' '}
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-600 to-slate-900">
            Calibrated AI Interviews
          </span>
        </h1>

        {/* Subtitle */}
        <p className="mt-6 text-base sm:text-lg lg:text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
          Experience real-time voice questions, instant 5-pillar rubric feedback, and 100% on-device WASM proctoring calibrated to Google, Amazon, and top tech standards.
        </p>

        {/* Call to Actions */}
        <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-3.5 sm:gap-4">
          <button
            onClick={() => navigate(user ? '/interviews' : '/register')}
            className="w-full sm:w-auto btn-primary px-7 py-3 text-sm shadow-md"
          >
            Start Free Mock Interview
            <HiOutlineArrowRight className="w-4 h-4 ml-1" />
          </button>
          <a
            href="#role-tracks"
            className="w-full sm:w-auto btn-secondary px-7 py-3 text-sm"
          >
            <HiOutlineCode className="w-4 h-4 mr-1 text-slate-500" />
            Explore Question Tracks
          </a>
        </div>

        {/* Micro-Trust Guarantees */}
        <div className="mt-5 flex items-center justify-center gap-6 text-[11px] text-slate-500 font-medium">
          <span className="flex items-center gap-1.5">
            <HiOutlineCheck className="w-3.5 h-3.5 text-emerald-600" /> No credit card required
          </span>
          <span className="flex items-center gap-1.5">
            <HiOutlineShieldCheck className="w-3.5 h-3.5 text-blue-600" /> 100% On-Device WASM Privacy
          </span>
          <span className="hidden sm:flex items-center gap-1.5">
            <HiOutlineSparkles className="w-3.5 h-3.5 text-amber-600" /> Calibrated 5-Pillar Rubric
          </span>
        </div>

        {/* Hero Interactive Studio Mockup - The Centerpiece */}
        <div id="studio-preview" className="mt-14 sm:mt-20 max-w-5xl mx-auto">
          <div className="bg-white border border-slate-200/90 rounded-2xl sm:rounded-3xl shadow-preview overflow-hidden text-left relative">
            
            {/* Window Header */}
            <div className="px-4 py-3 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-400/80" />
                <span className="w-3 h-3 rounded-full bg-amber-400/80" />
                <span className="w-3 h-3 rounded-full bg-emerald-400/80" />
                <span className="ml-3 text-[11px] font-mono text-slate-500 bg-white px-2.5 py-0.5 rounded-full border border-slate-200/80 shadow-xs hidden sm:inline">
                  interviewiq.studio/session/live-preview
                </span>
              </div>

              {/* Interactive Preview Tabs */}
              <div className="flex items-center p-0.5 bg-slate-200/70 rounded-full border border-slate-200 text-xs">
                <button
                  onClick={() => setPreviewTab('interview')}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                    previewTab === 'interview'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Live Interview Studio
                </button>
                <button
                  onClick={() => setPreviewTab('rubric')}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                    previewTab === 'rubric'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  5-Pillar Scorecard
                </button>
                <button
                  onClick={() => setPreviewTab('resume')}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                    previewTab === 'resume'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Resume ATS Scanner
                </button>
              </div>
            </div>

            {/* Mockup Tab 1: Live Voice Studio */}
            {previewTab === 'interview' && (
              <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-slate-50/30">
                {/* Left Column: AI Interviewer & Question Prompt */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200/80">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                        AI
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="text-sm font-semibold text-slate-900">Aditya (AI Lead Screener)</h4>
                          <span className="badge-primary">Speaking</span>
                        </div>
                        <p className="text-[11px] text-slate-500 font-mono">Backend Engineering · Question 2 of 5</p>
                      </div>
                    </div>
                    {/* Simulated Voice Waveform */}
                    <div className="flex items-center gap-1 h-5">
                      <span className="w-1 bg-blue-600 rounded-full animate-bounce h-4" />
                      <span className="w-1 bg-blue-600 rounded-full animate-bounce h-5 [animation-delay:0.1s]" />
                      <span className="w-1 bg-blue-600 rounded-full animate-bounce h-3 [animation-delay:0.2s]" />
                      <span className="w-1 bg-blue-600 rounded-full animate-bounce h-5 [animation-delay:0.3s]" />
                      <span className="w-1 bg-blue-600 rounded-full animate-bounce h-2 [animation-delay:0.4s]" />
                    </div>
                  </div>

                  <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/90 shadow-card">
                    <span className="badge-default mb-2">Technical Core · Concurrency</span>
                    <p className="text-sm font-medium text-slate-800 leading-relaxed">
                      "In Java 21, how does the internal bucket expansion of a HashMap operate under high concurrent access? Explain how hash collisions transition to red-black trees."
                    </p>
                  </div>

                  {/* Candidate Real-Time Audio Transcript Box */}
                  <div className="bg-slate-100/80 p-4 rounded-2xl border border-slate-200/80">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-[11px] font-semibold text-slate-700 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                        Candidate Voice Transcript (Live Speech-to-Text)
                      </span>
                      <span className="text-[10px] font-mono text-slate-500">00:48 / 02:00</span>
                    </div>
                    <p className="text-xs text-slate-700 font-mono leading-relaxed">
                      "When elements with the same hash code exceed the TREEIFY_THRESHOLD of 8, the linked list transitions to a red-black tree, reducing lookup complexity from O(n) to O(log n)..."
                    </p>
                  </div>
                </div>

                {/* Right Column: Proctoring & Calibrated Metrics */}
                <div className="lg:col-span-5 space-y-4">
                  {/* Client-Side Camera & Gaze Tracker */}
                  <div className="bg-slate-900 rounded-2xl p-4 text-white relative overflow-hidden shadow-xs">
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                        <span className="text-xs font-semibold">WebAssembly Proctor</span>
                      </div>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                        100% Client-Side
                      </span>
                    </div>

                    <div className="h-32 bg-slate-800/80 rounded-xl flex items-center justify-center border border-slate-700/60 relative">
                      <HiOutlineVideoCamera className="w-8 h-8 text-slate-500" />
                      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between text-[10px] font-mono px-2 py-1 rounded bg-slate-900/90 border border-slate-700">
                        <span className="text-emerald-400">Eye Contact: Optimal (96%)</span>
                        <span className="text-slate-400">No Tab Blur</span>
                      </div>
                    </div>
                  </div>

                  {/* Real-time calibration chip */}
                  <div className="bg-white p-4 rounded-2xl border border-slate-200/90 shadow-card space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-900">
                      <span>Live Scoring Confidence</span>
                      <span className="text-blue-600 font-mono">Calibrated (94%)</span>
                    </div>
                    <div className="w-full bg-slate-100 rounded-full h-2">
                      <div className="bg-blue-600 h-2 rounded-full w-[94%]" />
                    </div>
                    <p className="text-[11px] text-slate-500 leading-snug">
                      Speech articulation and technical terminology align with Senior Platform Engineer benchmark models.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Mockup Tab 2: 5-Pillar Scorecard */}
            {previewTab === 'rubric' && (
              <div className="p-6 sm:p-8 bg-slate-50/30">
                <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                  <div className="md:col-span-4 bg-white p-6 rounded-2xl border border-slate-200/90 shadow-card text-center space-y-2">
                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">Overall Benchmark</p>
                    <div className="text-5xl font-bold font-mono text-slate-900">8.8<span className="text-lg text-slate-400 font-normal">/10</span></div>
                    <span className="inline-block badge-success">Top 5% Candidate Percentile</span>
                    <p className="text-[11px] text-slate-500 pt-2">Recommended: Pass directly to Senior L5 Onsite</p>
                  </div>

                  <div className="md:col-span-8 grid grid-cols-2 gap-3">
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] text-slate-500 font-medium">Technical Accuracy</span>
                      <div className="text-xl font-bold text-slate-900 font-mono mt-0.5">9.2 / 10</div>
                      <p className="text-[10px] text-emerald-600 mt-1">Excellent theoretical and practical depth</p>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] text-slate-500 font-medium">Completeness</span>
                      <div className="text-xl font-bold text-slate-900 font-mono mt-0.5">8.6 / 10</div>
                      <p className="text-[10px] text-slate-500 mt-1">Covered time complexity and edge cases</p>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] text-slate-500 font-medium">Communication Clarity</span>
                      <div className="text-xl font-bold text-slate-900 font-mono mt-0.5">8.9 / 10</div>
                      <p className="text-[10px] text-blue-600 mt-1">Clear structural pacing with zero filler words</p>
                    </div>
                    <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
                      <span className="text-[11px] text-slate-500 font-medium">Confidence & Relevance</span>
                      <div className="text-xl font-bold text-slate-900 font-mono mt-0.5">8.5 / 10</div>
                      <p className="text-[10px] text-slate-500 mt-1">Direct answers without conversational deflection</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Mockup Tab 3: Resume ATS Scanner */}
            {previewTab === 'resume' && (
              <div className="p-6 sm:p-8 bg-slate-50/30 space-y-4">
                <div className="bg-white p-6 rounded-2xl border border-slate-200/90 shadow-card flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div>
                    <span className="badge-primary mb-1">ATS Match: Senior Backend Developer</span>
                    <h4 className="text-base font-bold text-slate-900">Resume_Alex_Backend_2026.pdf</h4>
                    <p className="text-xs text-slate-500 mt-1">Extracted 14 verified technical skills and 4 architectural competencies.</p>
                  </div>
                  <div className="text-center sm:text-right">
                    <span className="text-xs font-semibold text-slate-500">ATS Match Score</span>
                    <div className="text-3xl font-bold text-blue-600 font-mono">94%</div>
                  </div>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-slate-200/90 shadow-card">
                  <h5 className="text-xs font-semibold text-slate-800 mb-2">Verified Skill Tags Extracted:</h5>
                  <div className="flex flex-wrap gap-2">
                    {['Java 21', 'Spring Boot 3', 'PostgreSQL', 'Redis', 'Docker', 'Kubernetes', 'Kafka', 'System Design', 'CI/CD Pipelines'].map(s => (
                      <span key={s} className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Social Proof Stats Bar */}
        <div className="mt-16 sm:mt-24 grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 text-center">
          <div className="bento-card p-6">
            <div className="text-3xl sm:text-4xl font-bold font-mono text-slate-900">15,000+</div>
            <p className="text-xs font-semibold text-slate-600 mt-1">Mock Interviews Scored</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Calibrated across SDE & Backend tracks</p>
          </div>
          <div className="bento-card p-6">
            <div className="text-3xl sm:text-4xl font-bold font-mono text-slate-900">500+</div>
            <p className="text-xs font-semibold text-slate-600 mt-1">Curated Technical Questions</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Covering DSA, System Design & Frameworks</p>
          </div>
          <div className="bento-card p-6">
            <div className="text-3xl sm:text-4xl font-bold font-mono text-slate-900">94%</div>
            <p className="text-xs font-semibold text-slate-600 mt-1">Candidate Readiness Lift</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Reported confidence gain within 3 sessions</p>
          </div>
          <div className="bento-card p-6">
            <div className="text-3xl sm:text-4xl font-bold font-mono text-slate-900">100%</div>
            <p className="text-xs font-semibold text-slate-600 mt-1">WASM Video Privacy</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Zero camera footage sent to cloud servers</p>
          </div>
        </div>

      </section>

      {/* Bento Grid Feature Presentation */}
      <section id="features" className="py-20 lg:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-200/80">
        <div className="text-center max-w-2xl mx-auto mb-14">
          <span className="eyebrow-pill mb-3">Core Engineering</span>
          <h2 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight">
            Designed for Rigorous Technical Preparation
          </h2>
          <p className="mt-4 text-sm sm:text-base text-slate-600 leading-relaxed">
            Eliminate candidate anxiety with simulated environments that evaluate your exact speaking cadence, architectural tradeoffs, and code logic.
          </p>
        </div>

        {/* Asymmetric Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
          
          {/* Bento 1: Large 2-column feature */}
          <div className="md:col-span-7 bento-card flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 border border-blue-200/80 shadow-xs">
                <HiOutlineMicrophone className="w-5 h-5" />
              </div>
              <span className="badge-primary mb-2">Zero Audio Latency</span>
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                Real-Time Voice Articulation & WASM Gaze Proctoring
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                Web Speech APIs conduct full vocal simulations with zero audio upload delay. Concurrently, Google MediaPipe runs via client-side WebAssembly to evaluate gaze trajectory and focus, safeguarding candidate privacy.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-mono text-slate-500">
              <span>Speech-to-Text: Native Browser</span>
              <span className="text-emerald-600 font-semibold">100% On-Device</span>
            </div>
          </div>

          {/* Bento 2: 1-column feature */}
          <div className="md:col-span-5 bento-card flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center mb-4 border border-violet-200/80 shadow-xs">
                <HiOutlineDocumentText className="w-5 h-5" />
              </div>
              <span className="badge-default mb-2">Resume-Tailored Questions</span>
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                Automated CV ATS Scanner
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                Upload your resume in PDF or DOCX format. The parser identifies frameworks, years of experience, and automatically formulates questions targeting your claimed stack.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 text-xs font-medium text-violet-700 flex items-center gap-1">
              Supports PDF, DOC, DOCX <HiOutlineArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Bento 3: 1-column feature */}
          <div className="md:col-span-5 bento-card flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 border border-emerald-200/80 shadow-xs">
                <HiOutlineChartBar className="w-5 h-5" />
              </div>
              <span className="badge-success mb-2">Multi-Axis Rubric</span>
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                Calibrated 5-Pillar Scorecards
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                Receive nuanced ratings across Accuracy, Completeness, Clarity, Relevance, and Confidence—accompanied by concrete remediation recommendations.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 text-xs font-medium text-emerald-700 flex items-center gap-1">
              Actionable Feedback Reports <HiOutlineArrowRight className="w-3.5 h-3.5" />
            </div>
          </div>

          {/* Bento 4: Large 2-column feature */}
          <div className="md:col-span-7 bento-card flex flex-col justify-between">
            <div>
              <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center mb-4 shadow-xs">
                <HiOutlineCode className="w-5 h-5" />
              </div>
              <span className="badge-default mb-2">Targeted Domains</span>
              <h3 className="text-xl font-bold text-slate-900 tracking-tight">
                Production-Calibrated Question Banks
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
                Extensive question coverage spanning Software Engineering, Backend Architecture, Full Stack Engineering, Operating Systems, Database Internals, and Leadership Principles.
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs font-mono text-slate-500">
              <span>Difficulty: Easy · Medium · Hard</span>
              <span className="text-blue-600 font-semibold">500+ Verified Questions</span>
            </div>
          </div>

        </div>
      </section>

      {/* Interactive Role Tracks Section */}
      <section id="role-tracks" className="py-20 lg:py-28 bg-slate-100/60 border-t border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="eyebrow-pill mb-3">Calibration Tracks</span>
            <h2 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight">
              Calibrated For Your Exact Role
            </h2>
            <p className="mt-4 text-sm sm:text-base text-slate-600">
              Select your career track to inspect sample technical questions, evaluation pillars, and required stack depth.
            </p>
          </div>

          {/* Segmented Track Switcher */}
          <div className="flex flex-wrap items-center justify-center gap-2 mb-8">
            {Object.keys(roleTracks).map((key) => (
              <button
                key={key}
                onClick={() => setSelectedRoleTab(key)}
                className={`px-5 py-2.5 rounded-full text-xs font-semibold transition-all ${
                  selectedRoleTab === key
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                {roleTracks[key].title}
              </button>
            ))}
          </div>

          {/* Role Preview Card */}
          <div className="bento-card max-w-4xl mx-auto bg-white p-8">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-5 border-b border-slate-200/80">
              <div>
                <span className="badge-primary mb-1">{roleTracks[selectedRoleTab].level}</span>
                <h3 className="text-xl font-bold text-slate-900">{roleTracks[selectedRoleTab].title}</h3>
              </div>
              <button
                onClick={() => navigate(user ? '/interviews' : '/register')}
                className="btn-primary"
              >
                Practice This Track
                <HiOutlineArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="mt-6 space-y-5">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Evaluated Competencies</p>
                <div className="flex flex-wrap gap-2">
                  {roleTracks[selectedRoleTab].skills.map((skill) => (
                    <span key={skill} className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-800 border border-slate-200">
                      {skill}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200/90">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Sample Interview Question</span>
                <p className="text-sm font-semibold text-slate-900 mt-2 leading-relaxed">
                  "{roleTracks[selectedRoleTab].sampleQuestion}"
                </p>
                <p className="text-xs text-slate-500 mt-2 italic font-mono">
                  {roleTracks[selectedRoleTab].metrics}
                </p>
              </div>
            </div>
          </div>

        </div>
      </section>

      {/* 3-Step Workflow / How It Works Section */}
      <section id="how-it-works" className="py-20 lg:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-slate-200/80 relative">
        <div id="workflow" className="absolute -top-20" aria-hidden="true" />
        <div className="text-center max-w-2xl mx-auto mb-16">
          <span className="eyebrow-pill mb-3">Simple Process</span>
          <h2 className="text-3xl sm:text-5xl font-bold text-slate-900 tracking-tight">
            From Practice to Offer in 3 Steps
          </h2>
          <p className="mt-4 text-sm sm:text-base text-slate-600">
            A frictionless, self-service screening workflow designed for engineering excellence.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="bento-card relative">
            <span className="w-9 h-9 rounded-full bg-slate-900 text-white font-mono text-sm font-bold flex items-center justify-center mb-5 shadow-xs">
              01
            </span>
            <h3 className="text-lg font-bold text-slate-900">Select Track or Upload Resume</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              Choose from standardized curriculum tracks or upload your technical resume for bespoke, personalized interview screening.
            </p>
          </div>

          <div className="bento-card relative">
            <span className="w-9 h-9 rounded-full bg-blue-600 text-white font-mono text-sm font-bold flex items-center justify-center mb-5 shadow-xs">
              02
            </span>
            <h3 className="text-lg font-bold text-slate-900">Simulate Real-Time Voice Screen</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              Answer spoken questions in real-time. Camera gaze verification and timer constraints simulate actual live technical screening pressure.
            </p>
          </div>

          <div className="bento-card relative">
            <span className="w-9 h-9 rounded-full bg-emerald-600 text-white font-mono text-sm font-bold flex items-center justify-center mb-5 shadow-xs">
              03
            </span>
            <h3 className="text-lg font-bold text-slate-900">Review Rubric & Growth Plan</h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 leading-relaxed">
              Inspect granular scores across all 5 evaluation pillars, identify missing edge cases, and repeat calibrated sessions until mastery.
            </p>
          </div>
        </div>
      </section>

      {/* FAQ Section */}
      <section id="faq" className="py-20 lg:py-28 bg-slate-100/60 border-t border-slate-200/80">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-14">
            <span className="eyebrow-pill mb-3">Questions & Answers</span>
            <h2 className="text-3xl sm:text-4xl font-bold text-slate-900 tracking-tight">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, index) => (
              <div
                key={index}
                className="bg-white border border-slate-200/90 rounded-2xl overflow-hidden shadow-xs transition-all"
              >
                <button
                  onClick={() => toggleFaq(index)}
                  className="w-full px-6 py-4.5 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base text-slate-900 hover:text-blue-600 transition-colors"
                >
                  <span>{faq.q}</span>
                  <HiOutlineChevronDown
                    className={`w-4 h-4 text-slate-400 transition-transform duration-200 flex-shrink-0 ${
                      activeFaq === index ? 'rotate-180 text-blue-600' : ''
                    }`}
                  />
                </button>
                {activeFaq === index && (
                  <div className="px-6 pb-5 pt-1 text-xs sm:text-sm text-slate-600 leading-relaxed border-t border-slate-100">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom Conversion CTA Banner - MeetingIQ Style */}
      <section className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-slate-900 rounded-3xl p-10 sm:p-16 text-center text-white relative overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 -mt-12 -mr-12 w-96 h-96 bg-blue-600/20 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 -mb-12 -ml-12 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-2xl mx-auto">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-white/10 text-white border border-white/20 mb-6">
              <HiOutlineLightningBolt className="w-3.5 h-3.5 text-yellow-400" /> Instant Access
            </span>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight leading-tight">
              Ready to Ace Your Next Technical Screening?
            </h2>
            <p className="mt-4 text-slate-300 text-sm sm:text-base leading-relaxed">
              Join thousands of engineers practicing with calibrated AI interviews, on-device proctoring, and instant scoring.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
              <button
                onClick={() => navigate(user ? '/interviews' : '/register')}
                className="w-full sm:w-auto px-8 py-3.5 rounded-full text-xs sm:text-sm font-semibold bg-white text-slate-900 hover:bg-slate-100 active:bg-slate-200 transition-all shadow-lg flex items-center justify-center gap-2"
              >
                Start Free Mock Interview
                <HiOutlineArrowRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => navigate('/login')}
                className="w-full sm:w-auto px-6 py-3.5 rounded-full text-xs sm:text-sm font-semibold text-white hover:bg-white/10 border border-white/20 transition-all"
              >
                Sign In to Account
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Minimal Footer */}
      <footer className="border-t border-slate-200/80 bg-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" showWordmark={true} showTagline={false} />
            <span className="text-xs text-slate-400 border-l border-slate-200 pl-3">© 2026 InterviewIQ Inc. All rights reserved.</span>
          </div>

          <div className="flex items-center gap-6 text-xs text-slate-500 font-medium">
            <a href="#features" className="hover:text-slate-900 transition-colors">Features</a>
            <a href="#role-tracks" className="hover:text-slate-900 transition-colors">Role Tracks</a>
            <a href="#faq" className="hover:text-slate-900 transition-colors">FAQ</a>
            <span className="inline-flex items-center gap-1.5 text-emerald-600">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              All systems operational
            </span>
          </div>
        </div>
      </footer>

    </div>
  );
}
