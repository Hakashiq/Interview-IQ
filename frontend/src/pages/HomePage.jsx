import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
  HiOutlineVideoCamera, HiOutlineDocumentText, HiOutlineChartBar,
  HiOutlineArrowRight, HiOutlineShieldCheck, HiOutlineChevronDown,
  HiOutlineLockClosed, HiOutlineMenu, HiOutlineX
} from 'react-icons/hi';

export default function HomePage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeFaq, setActiveFaq] = useState(null);
  const [selectedRoleTab, setSelectedRoleTab] = useState('sde');

  const toggleFaq = (index) => {
    setActiveFaq(activeFaq === index ? null : index);
  };

  const roleTracks = {
    sde: {
      title: 'Software Development Engineer',
      level: 'Level II / Mid-Level',
      skills: ['Java 21', 'Data structures', 'System design', 'OOP patterns', 'Concurrency'],
      sampleQuestion: 'Explain the internal bucket expansion mechanism of HashMap in Java. How are hash collisions handled once treeification thresholds are met?',
      metrics: 'Evaluates time complexity, memory allocation trade-offs, and thread safety.'
    },
    backend: {
      title: 'Backend Platform Engineer',
      level: 'Mid-Senior',
      skills: ['Distributed services', 'Spring Boot', 'PostgreSQL', 'Redis', 'Connection pooling'],
      sampleQuestion: 'How does Spring Boot resolve bean dependency graphs at initialization, and how do you prevent circular dependencies across transaction boundaries?',
      metrics: 'Evaluates architectural layering, isolation levels, and idempotency.'
    },
    fullstack: {
      title: 'Full Stack Engineer',
      level: 'Mid-Level',
      skills: ['React 19', 'TypeScript', 'Tailwind CSS', 'REST / GraphQL', 'State management'],
      sampleQuestion: 'Describe how you maintain client-side token refresh cycles in a single-page architecture without dropping active network requests.',
      metrics: 'Evaluates component lifecycle, network resilience, and state boundary management.'
    },
    data: {
      title: 'Data & Pipeline Engineer',
      level: 'Mid-Senior',
      skills: ['SQL optimization', 'Query planning', 'Partitioning', 'Schema normalization', 'Python'],
      sampleQuestion: 'Compare B-Tree and hash indexing performance under high-write workloads, and outline how you inspect slow execution plans in production.',
      metrics: 'Evaluates I/O cost, index fragmentation, and execution bottlenecks.'
    }
  };

  const faqs = [
    {
      q: 'How does the voice interaction operate without latency?',
      a: 'InterviewIQ runs speech processing entirely within the browser via Web Speech APIs. Synthesized questions are articulated locally, and candidate answers are transcribed in real time. Only verified text is submitted to the evaluation engine, avoiding multi-megabyte audio round-trips.'
    },
    {
      q: 'Is webcam footage uploaded or stored remotely?',
      a: 'No. The proctoring engine loads Google MediaPipe FaceLandmarker via client-side WebAssembly (WASM). Landmark coordinates and gaze vectors are computed on your device and instantly discarded. Raw video frames never leave your browser.'
    },
    {
      q: 'Can interview sessions target specific resumes?',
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
    <div className="min-h-screen bg-[#FAFAFC] text-slate-900 selection:bg-blue-100 selection:text-blue-900 relative overflow-x-hidden">
      
      {/* Ambient Hero Gradient */}
      <div className="absolute inset-0 top-0 h-[640px] bg-[radial-gradient(ellipse_80%_60%_at_50%_-10%,rgba(59,130,246,0.11),rgba(255,255,255,0))] pointer-events-none" />

      {/* Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-3 group">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-mono text-xs font-semibold flex items-center justify-center flex-shrink-0 shadow-xs ring-1 ring-blue-500/20 group-hover:scale-105 transition-transform">
              IQ
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-slate-900 tracking-tight leading-none">InterviewIQ</span>
                <span className="text-[10px] font-mono text-blue-700 bg-blue-50 border border-blue-200/80 px-1.5 py-0.5 rounded leading-none font-medium">
                  v2.4
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-none">Technical Screening Studio</p>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <nav className="hidden md:flex items-center gap-6 text-xs text-slate-600 font-medium">
            <a href="#features" className="hover:text-blue-600 transition-colors">Capabilities</a>
            <a href="#roles" className="hover:text-blue-600 transition-colors">Role tracks</a>
            <a href="#security" className="hover:text-blue-600 transition-colors">Architecture</a>
            <a href="#faq" className="hover:text-blue-600 transition-colors">FAQ</a>
          </nav>

          {/* Header Action Buttons */}
          <div className="hidden md:flex items-center gap-3">
            {user ? (
              <div className="flex items-center gap-2.5">
                <Link to="/dashboard" className="btn-primary text-xs py-1.5 px-3">
                  Open dashboard
                </Link>
                <button onClick={logout} className="btn-ghost text-xs py-1.5 px-2.5">
                  Sign out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <Link to="/login" className="btn-secondary text-xs py-1.5 px-3">
                  Sign in
                </Link>
                <Link to="/register" className="btn-primary text-xs py-1.5 px-3">
                  Get started
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Menu Button */}
          <div className="md:hidden flex items-center">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1.5 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none border border-slate-200"
            >
              {mobileMenuOpen ? <HiOutlineX className="w-5 h-5" /> : <HiOutlineMenu className="w-5 h-5" />}
            </button>
          </div>

        </div>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-white border-b border-slate-200 px-4 py-3 space-y-2 text-xs">
            <a href="#features" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-slate-700">Capabilities</a>
            <a href="#roles" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-slate-700">Role tracks</a>
            <a href="#security" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-slate-700">Architecture</a>
            <a href="#faq" onClick={() => setMobileMenuOpen(false)} className="block py-1.5 text-slate-700">FAQ</a>
            <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
              {user ? (
                <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)} className="btn-primary text-center w-full py-2">
                  Open dashboard
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)} className="btn-secondary text-center w-full py-2">
                    Sign in
                  </Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)} className="btn-primary text-center w-full py-2">
                    Get started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="pt-16 pb-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto relative z-10">
        <div className="max-w-3xl">
          
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-blue-200/80 bg-blue-50/80 text-blue-700 text-[11px] font-mono mb-6 shadow-xs">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
            PLACEMENT EVALUATION &amp; TECHNICAL SCREENING
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold text-slate-900 tracking-tight leading-tight mb-4">
            Technical interview simulation with real-time verification and rubric evaluation.
          </h1>

          <p className="text-base text-slate-600 leading-relaxed mb-8 max-w-2xl font-normal">
            Calibrated interview stages for software engineering tracks. Features local browser speech synthesis, MediaPipe WASM gaze tracking, and 5-axis scoring without server video transit.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            {user ? (
              <Link to="/dashboard" className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5 shadow-sm">
                Go to candidate dashboard <HiOutlineArrowRight className="w-3.5 h-3.5" />
              </Link>
            ) : (
              <>
                <Link to="/register" className="btn-primary text-xs py-2 px-4 flex items-center gap-1.5 shadow-sm">
                  Start mock session <HiOutlineArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link to="/login" className="btn-secondary text-xs py-2 px-4">
                  Candidate sign in
                </Link>
              </>
            )}
            <a href="#roles" className="btn-ghost text-xs py-2 px-3">
              Explore tracks
            </a>
          </div>

        </div>

        {/* Live Product Preview Stage */}
        <div className="mt-12 border border-slate-200/90 rounded-xl bg-white shadow-card overflow-hidden">
          
          {/* Studio HUD Bar */}
          <div className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-slate-300">
            <div className="flex items-center gap-3">
              <span className="flex items-center gap-1.5 text-emerald-400 font-medium">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                SESSION ACTIVE
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400">TRACK: <span className="text-blue-300 font-medium">SDE II (SYSTEM DESIGN)</span></span>
            </div>
            <div className="flex items-center gap-4 text-slate-400 text-[11px]">
              <span>PROCTORING: <span className="text-emerald-400 font-medium bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">ONLINE (WASM)</span></span>
              <span>TIME: <span className="text-white font-mono tabular-nums">00:14:32</span></span>
            </div>
          </div>

          {/* Interactive Question Preview */}
          <div className="p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-slate-100 border border-slate-200 text-slate-700">
                  QUESTION 03 / 05
                </span>
                <span className="px-2 py-0.5 rounded text-[11px] font-mono bg-blue-50 border border-blue-200 text-blue-700 font-medium">
                  CONCURRENCY &amp; CACHING
                </span>
              </div>

              <h2 className="text-base font-medium text-slate-900 leading-snug">
                "Explain the internal bucket structure of HashMap in Java 8+. Under what exact load and collision conditions does treeification take place, and how does ConcurrentHashMap differ?"
              </h2>

              <div className="p-3.5 rounded-lg bg-blue-50/30 border border-blue-100/80 font-mono text-xs text-slate-700 leading-relaxed">
                <div className="text-[11px] text-blue-600 mb-1 font-sans font-medium flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                  Live Candidate Response Stream:
                </div>
                "In Java 8, HashMap resolves collisions via a linked list. Once a single bucket's collision threshold exceeds 8 elements and the total table capacity is at least 64, it converts into a Red-Black Tree with O(log n) lookup..."
              </div>
            </div>

            {/* Scorecard Mini Dossier */}
            <div className="border-t lg:border-t-0 lg:border-l border-slate-100 lg:pl-6 space-y-3">
              <div className="text-xs font-mono text-slate-500 flex items-center justify-between">
                <span>REAL-TIME TELEMETRY</span>
                <span className="w-2 h-2 rounded-full bg-emerald-500" />
              </div>
              
              <div className="space-y-2.5 text-xs">
                <div>
                  <div className="flex justify-between text-slate-600 text-[11px] mb-1">
                    <span>Technical accuracy</span>
                    <span className="font-mono text-emerald-700 font-semibold tabular-nums">8.8 / 10</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: '88%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-600 text-[11px] mb-1">
                    <span>Completeness</span>
                    <span className="font-mono text-blue-700 font-semibold tabular-nums">8.2 / 10</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full" style={{ width: '82%' }} />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-slate-600 text-[11px] mb-1">
                    <span>Clarity &amp; structure</span>
                    <span className="font-mono text-indigo-700 font-semibold tabular-nums">9.1 / 10</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-indigo-500 rounded-full" style={{ width: '91%' }} />
                  </div>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-100 text-[11px] text-slate-500 flex items-center justify-between font-mono">
                <span className="text-slate-600">GAZE: <strong className="text-emerald-700 font-semibold">CENTERED (98%)</strong></span>
                <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200/80 text-[10px]">VERIFIED</span>
              </div>
            </div>

          </div>

        </div>

        {/* Quantified Metrics Bar with Differentiated Minimal Cards */}
        <div className="mt-8 grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="card-blue p-4">
            <div className="text-2xl font-bold font-mono text-blue-700 tabular-nums">100%</div>
            <div className="text-xs text-slate-600 mt-1 font-medium">In-browser WASM proctoring</div>
            <div className="text-[11px] text-blue-600/80 mt-0.5 font-mono">Zero video leakage</div>
          </div>
          <div className="card-emerald p-4">
            <div className="text-2xl font-bold font-mono text-emerald-700 tabular-nums">5-Axis</div>
            <div className="text-xs text-slate-600 mt-1 font-medium">Standardized answer rubric</div>
            <div className="text-[11px] text-emerald-600/80 mt-0.5 font-mono">Multi-dimensional scoring</div>
          </div>
          <div className="card-violet p-4">
            <div className="text-2xl font-bold font-mono text-purple-700 tabular-nums">&lt; 20ms</div>
            <div className="text-xs text-slate-600 mt-1 font-medium">Local voice transcript turnaround</div>
            <div className="text-[11px] text-purple-600/80 mt-0.5 font-mono">Web Speech synthesis</div>
          </div>
          <div className="card-amber p-4">
            <div className="text-2xl font-bold font-mono text-amber-700 tabular-nums">0 Bytes</div>
            <div className="text-xs text-slate-600 mt-1 font-medium">Webcam footage uploaded</div>
            <div className="text-[11px] text-amber-600/80 mt-0.5 font-mono">Client-side privacy</div>
          </div>
        </div>

      </section>

      {/* Capabilities Section */}
      <section id="features" className="py-16 bg-white border-y border-slate-200/90">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-mono text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/80 inline-block mb-2 font-medium">
              CAPABILITIES
            </span>
            <p className="text-2xl font-semibold text-slate-900 tracking-tight">
              Screening infrastructure built for engineering accuracy.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            
            {/* Feature 1 - Blue Accent */}
            <div className="card-blue p-5 flex flex-col justify-between">
              <div>
                <div className="icon-box-blue mb-4">
                  <HiOutlineVideoCamera className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Adaptive questions</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-normal">
                  Google Gemini 2.0 calibrates question difficulty dynamically based on candidate background and previous answers.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-blue-100/70">
                <span className="badge-info">Web Speech I/O</span>
              </div>
            </div>

            {/* Feature 2 - Emerald Accent */}
            <div className="card-emerald p-5 flex flex-col justify-between">
              <div>
                <div className="icon-box-emerald mb-4">
                  <HiOutlineShieldCheck className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Client-side proctoring</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-normal">
                  MediaPipe FaceLandmarker executes in browser WASM. Monitors face presence and eye gaze locally without video transfer.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-emerald-100/70">
                <span className="badge-success">Air-gapped telemetry</span>
              </div>
            </div>

            {/* Feature 3 - Violet Accent */}
            <div className="card-violet p-5 flex flex-col justify-between">
              <div>
                <div className="icon-box-violet mb-4">
                  <HiOutlineDocumentText className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1.5">Resume intelligence</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-normal">
                  Extracts verified skills, project technical stacks, and experience depth from PDF/DOCX files to generate targeted inquiries.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-violet-100/70">
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-medium bg-purple-50 text-purple-700 border border-purple-200/80">
                  PDF / DOCX ingestion
                </span>
              </div>
            </div>

            {/* Feature 4 - Amber Accent */}
            <div className="card-amber p-5 flex flex-col justify-between">
              <div>
                <div className="icon-box-amber mb-4">
                  <HiOutlineChartBar className="w-4 h-4" />
                </div>
                <h3 className="text-sm font-semibold text-slate-900 mb-1.5">5-axis evaluation</h3>
                <p className="text-xs text-slate-600 leading-relaxed font-normal">
                  Scores answers across accuracy, completeness, clarity, relevance, and confidence with concrete remediation guidance.
                </p>
              </div>
              <div className="mt-5 pt-3 border-t border-amber-100/70">
                <span className="badge-warning">Actionable rubric</span>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* Role Tracks */}
      <section id="roles" className="py-16 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-8">
          <span className="text-xs font-mono text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/80 inline-block mb-2 font-medium">
            ROLE TRACKS
          </span>
          <p className="text-2xl font-semibold text-slate-900 tracking-tight">
            Role-calibrated engineering modules.
          </p>
        </div>

        {/* Track Selector Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {Object.keys(roleTracks).map((key) => (
            <button
              key={key}
              onClick={() => setSelectedRoleTab(key)}
              className={`px-3.5 py-1.5 rounded-md text-xs font-medium transition-all ${
                selectedRoleTab === key
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:text-blue-700 hover:border-blue-200 hover:bg-blue-50/40'
              }`}
            >
              {roleTracks[key].title}
            </button>
          ))}
        </div>

        {/* Selected Track Details Card */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs border-l-4 border-l-blue-600">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-4">
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold text-slate-900">{roleTracks[selectedRoleTab].title}</h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-blue-50 border border-blue-200/80 text-blue-700 font-medium">
                  {roleTracks[selectedRoleTab].level}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">{roleTracks[selectedRoleTab].metrics}</p>
            </div>
            <Link to="/interviews" className="btn-primary text-xs py-1.5 px-3.5 self-start sm:self-auto shadow-xs">
              Select track
            </Link>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <span className="text-[11px] font-mono text-slate-400 block mb-2 font-medium">TARGET COMPETENCIES</span>
              <div className="flex flex-wrap gap-1.5">
                {roleTracks[selectedRoleTab].skills.map((skill, idx) => (
                  <span key={idx} className="px-2.5 py-1 rounded bg-slate-50 border border-slate-200/90 text-xs font-mono text-slate-700 hover:border-blue-200 hover:bg-blue-50/40 hover:text-blue-800 transition-colors">
                    {skill}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-lg bg-gradient-to-r from-blue-50/40 via-indigo-50/20 to-white border border-blue-100/90">
              <span className="text-[11px] font-mono text-blue-700 block mb-1 font-medium flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />
                SAMPLE STAGE QUESTION
              </span>
              <p className="text-xs font-medium text-slate-800 leading-relaxed">
                "{roleTracks[selectedRoleTab].sampleQuestion}"
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Security Architecture */}
      <section id="security" className="py-16 bg-[#0b0f19] text-slate-200 border-y border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-12">
            <span className="text-xs font-mono text-blue-400 bg-blue-950/80 px-2 py-0.5 rounded border border-blue-800/80 inline-block mb-2 font-medium">
              SECURITY &amp; PRIVACY
            </span>
            <h2 className="text-2xl font-semibold tracking-tight text-white">
              In-browser proctoring architecture.
            </h2>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              Video streams and facial landmark detection execute strictly inside the client's WebAssembly sandbox. No raw image data is transmitted.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-blue-500/40 transition-colors">
              <div className="w-9 h-9 rounded-lg border border-blue-800/80 bg-blue-950/80 text-blue-400 flex items-center justify-center mb-3.5 shadow-xs">
                <HiOutlineVideoCamera className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-white mb-1.5">MediaPipe WASM</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                478 facial landmarks and gaze orientation vectors are evaluated locally at device display rate.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 transition-colors">
              <div className="w-9 h-9 rounded-lg border border-emerald-800/80 bg-emerald-950/80 text-emerald-400 flex items-center justify-center mb-3.5 shadow-xs">
                <HiOutlineLockClosed className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-white mb-1.5">Zero cloud video</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Frames are discarded immediately upon processing. No frames, clips, or screenshots are written to external disks.
              </p>
            </div>

            <div className="p-5 rounded-xl bg-slate-900/90 border border-slate-800 hover:border-indigo-500/40 transition-colors">
              <div className="w-9 h-9 rounded-lg border border-indigo-800/80 bg-indigo-950/80 text-indigo-400 flex items-center justify-center mb-3.5 shadow-xs">
                <HiOutlineShieldCheck className="w-4 h-4" />
              </div>
              <h3 className="text-sm font-semibold text-white mb-1.5">Integrity logs</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Browser focus disruption and multiple-face flags generate client-side event logs to verify interview authenticity.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Accordion FAQ */}
      <section id="faq" className="py-16 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <span className="text-xs font-mono text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200/80 inline-block mb-2 font-medium">
            FREQUENTLY ASKED QUESTIONS
          </span>
          <p className="text-2xl font-semibold text-slate-900 tracking-tight">
            System operation and policies.
          </p>
        </div>

        <div className="space-y-2.5">
          {faqs.map((faq, idx) => (
            <div
              key={idx}
              className={`rounded-lg border transition-all ${
                activeFaq === idx
                  ? 'border-blue-200 bg-blue-50/20 shadow-xs'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <button
                onClick={() => toggleFaq(idx)}
                className="w-full px-4 py-3.5 text-left flex items-center justify-between text-xs font-medium text-slate-900 focus:outline-none"
              >
                <span className={activeFaq === idx ? 'text-blue-900 font-semibold' : 'text-slate-800'}>{faq.q}</span>
                <HiOutlineChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${activeFaq === idx ? 'rotate-180 text-blue-600' : ''}`} />
              </button>
              {activeFaq === idx && (
                <div className="px-4 pb-3.5 text-xs text-slate-600 leading-relaxed border-t border-blue-100/60 pt-2.5">
                  {faq.a}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded bg-slate-900 text-white font-mono text-[11px] font-semibold flex items-center justify-center">
              IQ
            </div>
            <div>
              <span className="font-semibold text-xs text-slate-900">InterviewIQ</span>
              <span className="text-xs text-slate-500 ml-2">Technical Screening &amp; Verification Studio</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-5 text-xs text-slate-600">
            <a href="#features" className="hover:text-slate-900">Capabilities</a>
            <a href="#roles" className="hover:text-slate-900">Tracks</a>
            <a href="#security" className="hover:text-slate-900">Architecture</a>
            <a href="#faq" className="hover:text-slate-900">FAQ</a>
            <Link to="/login" className="hover:text-slate-900">Sign in</Link>
          </div>

          <p className="text-xs font-mono text-slate-400">
            &copy; {new Date().getFullYear()} InterviewIQ
          </p>
        </div>
      </footer>

    </div>
  );
}
