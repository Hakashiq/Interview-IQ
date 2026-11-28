import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import toast from 'react-hot-toast';
import BrandLogo from '../components/common/BrandLogo';
import {
  HiOutlineArrowRight, HiOutlineClock,
  HiOutlineCheckCircle, HiOutlineLightningBolt, HiOutlineSparkles,
  HiOutlineStop, HiOutlineMicrophone, HiOutlineChartBar,
  HiOutlineVideoCamera, HiOutlineExclamation, HiOutlineVolumeUp,
  HiOutlineExclamationCircle, HiOutlineShieldCheck
} from 'react-icons/hi';

export default function InterviewSessionPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const textareaRef = useRef(null);
  const recognitionRef = useRef(null);
  const videoRef = useRef(null);

  const [interview, setInterview] = useState(null);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [answer, setAnswer] = useState('');
  const [inputError, setInputError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0);
  const [feedback, setFeedback] = useState(null);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(true);

  // Cheat Warning State
  const [warnings, setWarnings] = useState(3);
  const [cheated, setCheated] = useState(false);

  // Avatar and Camera States
  const [isAvatarSpeaking, setIsAvatarSpeaking] = useState(false);
  const [interviewerAvatar, setInterviewerAvatar] = useState('Neha');
  const [webcamStream, setWebcamStream] = useState(null);
  const [proctorWarning, setProctorWarning] = useState(null);

  // Refs for MediaPipe and Proctoring
  const landmarkerRef = useRef(null);
  const violationCounterRef = useRef(0);
  const lastViolationTypeRef = useRef(null);

  // Load avatar preferences
  useEffect(() => {
    const prefs = JSON.parse(localStorage.getItem('interview-preferences') || '{}');
    setInterviewerAvatar(prefs.interviewerAvatar || 'Neha');
  }, []);

  // Speech synthesis question speaker (with robust async voice loading)
  const speakQuestion = (text) => {
    if (!text) return;
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);

      const setVoiceAndSpeak = () => {
        const voices = window.speechSynthesis.getVoices();
        if (voices.length > 0) {
          if (interviewerAvatar === 'Neha') {
            const femaleVoice = voices.find(v => v.lang.includes('IN') && v.name.toLowerCase().includes('female'))
              || voices.find(v => v.name.toLowerCase().includes('female'))
              || voices.find(v => v.name.toLowerCase().includes('google') && v.name.toLowerCase().includes('zira'))
              || voices.find(v => v.lang.startsWith('en') && v.name.toLowerCase().includes('female'));
            if (femaleVoice) utterance.voice = femaleVoice;
          } else if (interviewerAvatar === 'Aditya') {
            const maleVoice = voices.find(v => v.lang.includes('IN') && v.name.toLowerCase().includes('male'))
              || voices.find(v => v.name.toLowerCase().includes('male'))
              || voices.find(v => v.name.toLowerCase().includes('google') && v.name.toLowerCase().includes('david'))
              || voices.find(v => v.lang.startsWith('en') && v.name.toLowerCase().includes('male'));
            if (maleVoice) utterance.voice = maleVoice;
          } else if (interviewerAvatar === 'RoboRecruit') {
            const robotVoice = voices.find(v => v.name.toLowerCase().includes('robot') || v.name.toLowerCase().includes('bot'))
              || voices.find(v => v.name.toLowerCase().includes('google') && v.name.toLowerCase().includes('david'))
              || voices.find(v => v.lang.startsWith('en') && v.name.toLowerCase().includes('male'));
            if (robotVoice) utterance.voice = robotVoice;
            utterance.pitch = 0.5;
            utterance.rate = 0.85;
          }
        }
        utterance.onstart = () => setIsAvatarSpeaking(true);
        utterance.onend = () => setIsAvatarSpeaking(false);
        utterance.onerror = () => setIsAvatarSpeaking(false);
        window.speechSynthesis.speak(utterance);
      };

      if (window.speechSynthesis.getVoices().length === 0) {
        window.speechSynthesis.onvoiceschanged = () => {
          setVoiceAndSpeak();
          window.speechSynthesis.onvoiceschanged = null;
        };
      } else {
        setVoiceAndSpeak();
      }
    }
  };

  // Speak when question loads
  useEffect(() => {
    if (currentQuestion && currentQuestion.questionText) {
      const timer = setTimeout(() => {
        speakQuestion(currentQuestion.questionText);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [currentQuestion]);

  // Cancel speech on unmount
  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  // Request camera and setup stream
  useEffect(() => {
    let activeStream = null;

    const startWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 320, height: 240, facingMode: 'user' },
          audio: false
        });
        activeStream = stream;
        setWebcamStream(stream);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.error('Webcam access error:', err);
        toast.error('Could not activate webcam. Stay visible during the interview!');
      }
    };

    if (!loading && !completed && !cheated) {
      startWebcam();
    }

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [loading, completed, cheated]);

  // Bind webcam stream when video ref is ready
  useEffect(() => {
    if (webcamStream && videoRef.current) {
      videoRef.current.srcObject = webcamStream;
    }
  }, [webcamStream, videoRef]);

  // Initialize MediaPipe FaceLandmarker
  useEffect(() => {
    let active = true;
    const initLandmarker = async () => {
      try {
        const { FilesetResolver, FaceLandmarker } = await import('@mediapipe/tasks-vision');
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.8/wasm"
        );
        const landmarker = await FaceLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker_with_blendshapes/float16/1/face_landmarker_with_blendshapes.task",
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numFaces: 2
        });
        if (active) {
          landmarkerRef.current = landmarker;
          console.log("MediaPipe FaceLandmarker initialized successfully.");
        }
      } catch (err) {
        console.error("Error initializing MediaPipe FaceLandmarker:", err);
      }
    };
    initLandmarker();
    return () => {
      active = false;
    };
  }, []);

  // Proctoring handler for MediaPipe results
  const handleProctoringResults = (results) => {
    let currentViolation = null;

    if (!results || !results.faceLandmarks || results.faceLandmarks.length === 0) {
      currentViolation = "NO_FACE";
    } else if (results.faceLandmarks.length > 1) {
      currentViolation = "MULTIPLE_FACES";
    } else {
      const landmarks = results.faceLandmarks[0];
      const nose = landmarks[4];
      const leftEye = landmarks[33];
      const rightEye = landmarks[263];

      if (nose && leftEye && rightEye) {
        const distLeft = Math.sqrt(Math.pow(nose.x - leftEye.x, 2) + Math.pow(nose.y - leftEye.y, 2));
        const distRight = Math.sqrt(Math.pow(nose.x - rightEye.x, 2) + Math.pow(nose.y - rightEye.y, 2));
        const horizontalRatio = distLeft / distRight;

        const forehead = landmarks[10];
        const chin = landmarks[152];
        let verticalRatio = 1.0;
        if (forehead && chin) {
          const distTop = Math.sqrt(Math.pow(nose.x - forehead.x, 2) + Math.pow(nose.y - forehead.y, 2));
          const distBottom = Math.sqrt(Math.pow(nose.x - chin.x, 2) + Math.pow(nose.y - chin.y, 2));
          verticalRatio = distTop / distBottom;
        }

        if (horizontalRatio < 0.45 || horizontalRatio > 2.2) {
          currentViolation = "LOOKING_AWAY";
        } else if (verticalRatio < 0.45 || verticalRatio > 2.2) {
          currentViolation = "LOOKING_AWAY";
        }
      }
    }

    if (currentViolation) {
      let msg = "";
      if (currentViolation === "NO_FACE") msg = "Camera alert: No face detected. Remain in frame.";
      else if (currentViolation === "MULTIPLE_FACES") msg = "Proctor warning: Multiple people detected in frame.";
      else if (currentViolation === "LOOKING_AWAY") msg = "Attention alert: Maintain eye contact with screen.";

      setProctorWarning(msg);

      if (lastViolationTypeRef.current === currentViolation) {
        violationCounterRef.current += 1;
        if (violationCounterRef.current >= 12) {
          violationCounterRef.current = 0;
          setWarnings(prev => {
            const nextWarnings = prev - 1;
            if (nextWarnings <= 0) {
              setCheated(true);
              toast.error('Session terminated: Persistent proctoring violations recorded.', { duration: 6000 });
              api.post('/users/penalty').catch(() => {});
              setTimeout(() => {
                localStorage.clear();
                window.location.href = '/login';
              }, 5000);
            } else {
              toast.error(`Proctoring violation recorded. Remaining warnings: ${nextWarnings}/3`, {
                duration: 4000,
                position: 'top-center'
              });
            }
            return nextWarnings;
          });
        }
      } else {
        lastViolationTypeRef.current = currentViolation;
        violationCounterRef.current = 1;
      }
    } else {
      setProctorWarning(null);
      lastViolationTypeRef.current = null;
      if (violationCounterRef.current > 0) {
        violationCounterRef.current -= 1;
      }
    }
  };

  // MediaPipe detection animation loop
  useEffect(() => {
    let animationFrameId = null;
    let lastDetectionTime = 0;

    const detect = async (time) => {
      if (!webcamStream || !landmarkerRef.current || !videoRef.current || completed || cheated) {
        animationFrameId = requestAnimationFrame(detect);
        return;
      }

      if (time - lastDetectionTime < 250) {
        animationFrameId = requestAnimationFrame(detect);
        return;
      }
      lastDetectionTime = time;

      const video = videoRef.current;
      if (video.readyState >= 2) {
        try {
          const results = landmarkerRef.current.detectForVideo(video, time);
          handleProctoringResults(results);
        } catch (err) {
          console.error("Proctoring detection loop error:", err);
        }
      }

      animationFrameId = requestAnimationFrame(detect);
    };

    if (webcamStream) {
      animationFrameId = requestAnimationFrame(detect);
    }

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [webcamStream, completed, cheated]);

  // Speech Recognition State
  const [isListening, setIsListening] = useState(false);

  // Speech Recognition Setup
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      const rec = new SpeechRecognition();
      rec.continuous = true;
      rec.interimResults = false;
      rec.lang = 'en-US';

      rec.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript;
        setAnswer(prev => prev + (prev ? ' ' : '') + transcript);
      };

      rec.onerror = (e) => {
        console.error('Speech recognition error', e);
        setIsListening(false);
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
    }
  }, []);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      toast.error('Speech recognition is not supported in this browser. Please use Chrome, Safari or Edge.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      try {
        recognitionRef.current.start();
        setIsListening(true);
        toast.success('Dictation active. Speak clearly into your microphone.');
      } catch (err) {
        toast.error('Failed to start speech recognition');
      }
    }
  };

  // Visibility and Blur Event Listener (Cheat Detection)
  useEffect(() => {
    if (completed || loading || cheated) return;

    let ignoreFirstBlur = true;

    const triggerCheatWarning = async () => {
      if (isListening && recognitionRef.current) {
        recognitionRef.current.stop();
        setIsListening(false);
      }

      setWarnings(prev => {
        const nextWarnings = prev - 1;
        if (nextWarnings <= 0) {
          setCheated(true);
          toast.error('Penalty triggered: Account locked for 24 hours.', { duration: 6000 });
          api.post('/users/penalty').catch(() => {});
          
          setTimeout(() => {
            localStorage.clear();
            window.location.href = '/login';
          }, 5000);
        } else {
          toast((t) => (
            <div className="flex flex-col gap-1">
              <span className="font-semibold text-amber-900">Attention: Tab switch or window blur detected</span>
              <span className="text-xs text-amber-700">Please keep full focus on the interview stage. Warnings remaining: {nextWarnings}/3</span>
            </div>
          ), {
            style: {
              border: '1px solid #fde68a',
              padding: '14px 16px',
              color: '#92400e',
              background: '#fffbeb',
            },
            icon: '⚠️',
            duration: 5000,
          });
        }
        return nextWarnings;
      });
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerCheatWarning();
      }
    };

    const handleWindowBlur = () => {
      if (ignoreFirstBlur) {
        ignoreFirstBlur = false;
        return;
      }
      triggerCheatWarning();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [completed, loading, cheated, isListening]);

  // Timer
  useEffect(() => {
    if (completed || loading || cheated) return;
    const timer = setInterval(() => setTimeElapsed(t => t + 1), 1000);
    return () => clearInterval(timer);
  }, [completed, loading, cheated]);

  // Load interview
  useEffect(() => {
    const loadInterview = async () => {
      try {
        const res = await api.get(`/interviews/${id}`);
        setInterview(res.data);
        setTotalQuestions(res.data.totalQuestions || 5);

        const qRes = await api.get(`/interviews/${id}/next-question`);
        setCurrentQuestion(qRes.data);
        setCurrentIndex(1);
      } catch (err) {
        toast.error('Failed to load interview');
        navigate('/interviews');
      } finally {
        setLoading(false);
      }
    };
    loadInterview();
  }, [id, navigate]);

  const formatTime = (seconds) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const handleSubmitAnswer = async () => {
    const trimmed = answer.trim();
    if (!trimmed) {
      setInputError('Please provide an answer before submitting.');
      toast.error('Please provide an answer before submitting.');
      return;
    }

    if (trimmed.length < 5) {
      setInputError('Response is too brief. Please provide a substantive response (at least 5 characters).');
      toast.error('Response is too brief (minimum 5 characters).');
      return;
    }

    if (answer.length > 5000) {
      setInputError('Response exceeds maximum length limit of 5,000 characters.');
      toast.error('Response exceeds 5,000 character limit.');
      return;
    }

    setInputError(null);

    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
    }

    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await api.post(`/interviews/${id}/submit-answer`, {
        interviewQuestionId: currentQuestion.interviewQuestionId,
        answerText: answer,
        timeTakenSeconds: timeElapsed,
      });

      setFeedback(res.data.feedback);
      toast.success('Answer evaluated successfully ✨');
    } catch (err) {
      toast.error('Failed to submit answer');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNextQuestion = async () => {
    setFeedback(null);
    setAnswer('');
    setInputError(null);
    setTimeElapsed(0);

    if (currentIndex >= totalQuestions) {
      try {
        setCompleted(true);
        await api.post(`/interviews/${id}/complete`);
        toast.success('Interview completed! 🎉');
        navigate(`/interviews/${id}/results`);
      } catch (err) {
        setCompleted(false);
        toast.error('Failed to complete interview');
      }
      return;
    }

    try {
      const res = await api.get(`/interviews/${id}/next-question`);
      setCurrentQuestion(res.data);
      setCurrentIndex(prev => prev + 1);
      textareaRef.current?.focus();
    } catch (err) {
      toast.error('Failed to load next question');
    }
  };

  const handleEndInterview = async () => {
    try {
      setCompleted(true);
      await api.post(`/interviews/${id}/complete`);
      toast.success('Interview ended');
      navigate(`/interviews/${id}/results`);
    } catch (err) {
      setCompleted(false);
      toast.error('Failed to end interview');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFC]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <div>
            <p className="text-slate-900 font-medium text-sm">Initializing interview stage</p>
            <p className="text-slate-500 text-xs mt-0.5">Calibrating question set and proctoring telemetry...</p>
          </div>
        </div>
      </div>
    );
  }

  if (cheated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFC] p-4">
        <div className="bg-white border border-red-200 rounded-2xl p-8 max-w-md w-full text-center shadow-card">
          <div className="w-12 h-12 rounded-xl border border-red-200 bg-red-50 mx-auto flex items-center justify-center mb-4 text-red-600">
            <HiOutlineStop className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-slate-900 mb-2">Session Terminated</h1>
          <p className="text-slate-600 text-xs mb-4 leading-relaxed font-normal">
            Persistent proctoring or tab-focus violations exceeded the allowable threshold.
            This session has been recorded and closed.
          </p>
          <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
            <div className="h-full bg-red-600 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (completed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAFAFC]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div className="w-8 h-8 border-2 border-slate-900 border-t-transparent rounded-full animate-spin" />
          <div>
            <p className="text-slate-900 font-semibold text-sm">Compiling evaluation report</p>
            <p className="text-slate-500 text-xs mt-0.5">Calculating 5-axis rubric metrics...</p>
          </div>
        </div>
      </div>
    );
  }

  const avatarLabels = {
    Neha: { title: 'Neha', subtitle: 'Technical Recruiter · Indian English' },
    Aditya: { title: 'Aditya', subtitle: 'Staff Engineer · Technical Lead' },
    RoboRecruit: { title: 'RoboRecruit', subtitle: 'Deterministic Evaluator · Precise' },
  };

  const personaMeta = avatarLabels[interviewerAvatar] || avatarLabels.Neha;

  return (
    <div className="min-h-screen bg-[#FAFAFC] flex flex-col font-sans text-slate-900 selection:bg-slate-200">
      
      {/* Top Studio Header Bar (MeetingIQ Glassmorphic Style) */}
      <header className="h-16 bg-white/90 backdrop-blur-md border-b border-slate-200/90 flex items-center justify-between px-4 sm:px-6 lg:px-8 sticky top-0 z-30 shadow-xs">
        <div className="flex items-center gap-3.5">
          <div className="flex items-center gap-2.5">
            <BrandLogo size="sm" showWordmark={false} />
            <div>
              <span className="text-xs font-bold text-slate-900 tracking-tight">Interview Studio</span>
            </div>
          </div>
          <div className="h-3.5 w-px bg-slate-200 hidden sm:block" />
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-100 border border-slate-200/80 text-slate-800 font-medium">
              {interview?.jobRole}
            </span>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-50 border border-slate-200/80 text-slate-600 uppercase">
              {interview?.difficulty}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {/* Warnings Counter */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200/90 bg-slate-50 text-[11px] font-mono text-slate-700 font-medium">
            <span className="text-slate-400">STRIKES:</span>
            <span className="font-semibold text-slate-900">{3 - warnings}/3</span>
          </div>

          {/* Time Elapsed */}
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 border border-slate-200/90 text-slate-800 font-mono text-[11px] font-medium">
            <HiOutlineClock className="w-3.5 h-3.5 text-slate-400" />
            <span className="tabular-nums">{formatTime(timeElapsed)}</span>
          </div>

          {/* Progress Indicator */}
          <div className="hidden md:flex items-center gap-2.5 pl-1">
            <span className="text-[11px] font-mono text-slate-500">
              <strong className="text-slate-900 font-bold">{currentIndex}</strong>/{totalQuestions}
            </span>
            <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden border border-slate-200/80">
              <div
                className="h-full bg-slate-900 rounded-full transition-[width] duration-300"
                style={{ width: `${(currentIndex / totalQuestions) * 100}%` }}
              />
            </div>
          </div>

          {/* End Button */}
          <button
            id="end-interview-btn"
            onClick={handleEndInterview}
            className="text-xs py-1.5 px-3 text-slate-500 hover:text-red-600 rounded-full border border-slate-200/80 hover:border-red-200 hover:bg-red-50/50 transition-all flex items-center gap-1.5"
            title="Conclude current interview session"
          >
            <HiOutlineStop className="w-3.5 h-3.5" />
            <span className="hidden sm:inline font-medium">End session</span>
          </button>
        </div>
      </header>

      {/* Main Studio Arena */}
      <main className="flex-1 max-w-6xl mx-auto w-full p-4 sm:p-6 lg:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left Column: Question Prompt & Response Form */}
          <div className="lg:col-span-8 space-y-5">
            
            {/* Question Prompt Bento Card */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-card relative">
              <div className="flex items-center justify-between gap-4 mb-3">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-slate-500 tracking-wider">
                    QUESTION {currentIndex} OF {totalQuestions}
                  </span>
                  {currentQuestion?.category && (
                    <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono bg-slate-100 border border-slate-200 text-slate-700 font-medium">
                      {currentQuestion.category}
                    </span>
                  )}
                </div>
                <button
                  onClick={() => speakQuestion(currentQuestion?.questionText)}
                  className={`text-xs px-3 py-1.5 rounded-full border flex items-center gap-1.5 transition-all font-medium ${
                    isAvatarSpeaking
                      ? 'bg-blue-50 border-blue-200 text-blue-700 font-semibold shadow-xs'
                      : 'bg-white border-slate-200/90 hover:bg-slate-50 text-slate-700'
                  }`}
                  title="Audio playback"
                >
                  <HiOutlineVolumeUp className="w-3.5 h-3.5 text-blue-600" />
                  <span>{isAvatarSpeaking ? 'Speaking...' : 'Listen'}</span>
                </button>
              </div>

              <h2 className="text-base sm:text-lg font-semibold text-slate-900 leading-snug">
                {currentQuestion?.questionText || 'Loading question...'}
              </h2>
            </div>

            {/* Answer Input or Feedback View */}
            {!feedback ? (
              <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-card space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <label htmlFor="answer-textarea" className="text-xs font-semibold text-slate-900">
                      Candidate Response
                    </label>
                    <span className={`text-[11px] font-mono ${answer.length > 5000 ? 'text-rose-600 font-semibold' : 'text-slate-400'}`}>
                      ({answer.length} / 5,000 characters)
                    </span>
                  </div>

                  {/* Speech Dictation Button */}
                  <button
                    type="button"
                    onClick={toggleListening}
                    className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium transition-all ${
                      isListening
                        ? 'bg-rose-50 border-rose-200 text-rose-700 font-semibold shadow-xs'
                        : 'bg-white border-slate-200/90 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span className={`w-2 h-2 rounded-full ${isListening ? 'bg-rose-600 animate-pulse' : 'bg-slate-400'}`} />
                    <span>{isListening ? 'Transcribing...' : 'Voice Dictation'}</span>
                  </button>
                </div>

                <div className="relative">
                  <textarea
                    ref={textareaRef}
                    id="answer-textarea"
                    value={answer}
                    onChange={(e) => {
                      setAnswer(e.target.value);
                      if (inputError) setInputError(null);
                    }}
                    aria-invalid={!!inputError}
                    placeholder="Provide technical rationale, architecture tradeoffs, edge cases, and runtime complexity..."
                    rows={8}
                    className={`w-full rounded-xl p-4 font-mono text-xs placeholder-slate-400 focus:outline-none transition-all leading-relaxed resize-y ${
                      inputError
                        ? 'bg-rose-50/20 border border-rose-300 text-rose-900 focus:border-rose-400 focus:bg-white'
                        : 'bg-slate-50/50 border border-slate-200 text-slate-900 focus:bg-white focus:border-slate-400'
                    }`}
                  />
                  {inputError && (
                    <p className="text-xs text-rose-600 flex items-center gap-1 mt-1.5 font-medium">
                      <HiOutlineExclamationCircle className="w-3.5 h-3.5 flex-shrink-0" />
                      <span>{inputError}</span>
                    </p>
                  )}
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <p className="text-[11px] text-slate-400 font-mono">
                    Cite algorithms, concurrency boundaries, and data structures.
                  </p>
                  <button
                    id="submit-answer-btn"
                    onClick={handleSubmitAnswer}
                    disabled={submitting || !answer.trim()}
                    className="w-full sm:w-auto px-6 py-2.5 rounded-full text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-card hover:shadow-card-hover transition-all flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {submitting ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                        <span>Evaluating...</span>
                      </>
                    ) : (
                      <span>Submit Response</span>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              /* Post-Answer Evaluation Card (MeetingIQ Bento) */
              <div className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-card space-y-5">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Answer Evaluation</h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">Multidimensional score calibrated against benchmark rubric</p>
                  </div>
                  <div className="text-right">
                    <span className="text-[10px] text-slate-400 font-mono block">Overall</span>
                    <span className="text-xl font-mono font-bold text-slate-900 tabular-nums">
                      {feedback.overallScore} / 10
                    </span>
                  </div>
                </div>

                {/* Score Matrix */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Accuracy', score: feedback.technicalAccuracy },
                    { label: 'Completeness', score: feedback.completeness },
                    { label: 'Clarity', score: feedback.communication },
                    { label: 'Relevance', score: feedback.relevance },
                  ].map(({ label, score }) => (
                    <div key={label} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/60 text-center">
                      <p className="text-base font-mono font-bold text-slate-900 tabular-nums">
                        {score || 0}<span className="text-xs font-normal text-slate-400">/10</span>
                      </p>
                      <p className="text-[11px] text-slate-500 font-medium mt-0.5">{label}</p>
                    </div>
                  ))}
                </div>

                {/* Strengths & Weaknesses */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {feedback.strengths && (
                    <div className="p-4 rounded-xl border border-emerald-200/80 bg-emerald-50/40 text-slate-800">
                      <h4 className="text-[11px] font-mono font-semibold text-emerald-800 mb-1 flex items-center gap-1.5">
                        <HiOutlineCheckCircle className="w-3.5 h-3.5 text-emerald-600" />
                        Identified Strengths
                      </h4>
                      <p className="text-xs text-slate-700 leading-relaxed">{feedback.strengths}</p>
                    </div>
                  )}
                  {feedback.weaknesses && (
                    <div className="p-4 rounded-xl border border-amber-200/80 bg-amber-50/40 text-slate-800">
                      <h4 className="text-[11px] font-mono font-semibold text-amber-800 mb-1 flex items-center gap-1.5">
                        <HiOutlineExclamation className="w-3.5 h-3.5 text-amber-600" />
                        Areas for Revision
                      </h4>
                      <p className="text-xs text-slate-700 leading-relaxed">{feedback.weaknesses}</p>
                    </div>
                  )}
                </div>

                {feedback.improvements && (
                  <div className="p-4 rounded-xl border border-blue-200/80 bg-blue-50/40 text-slate-800">
                    <h4 className="text-[11px] font-mono font-semibold text-blue-800 mb-1 flex items-center gap-1.5">
                      <HiOutlineLightningBolt className="w-3.5 h-3.5 text-blue-600" />
                      Key Concepts Missed
                    </h4>
                    <p className="text-xs text-slate-700 leading-relaxed">{feedback.improvements}</p>
                  </div>
                )}

                {/* Next Step Action */}
                <button
                  id="next-question-btn"
                  onClick={handleNextQuestion}
                  className="w-full py-3 px-5 rounded-full text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 shadow-card hover:shadow-card-hover transition-all flex items-center justify-center gap-2"
                >
                  {currentIndex >= totalQuestions ? (
                    <span>Complete Assessment &amp; Generate Report</span>
                  ) : (
                    <>
                      <span>Proceed to Next Question</span>
                      <HiOutlineArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Voice Synthesizer HUD + Candidate Video */}
          <div className="lg:col-span-4 space-y-4 lg:sticky lg:top-20">
            
            {/* Voice Waveform HUD Card */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-card space-y-3.5">
              <div className="flex items-center justify-between text-xs pb-1">
                <span className="font-semibold text-slate-900">Audio Synthesizer</span>
                <span className="font-mono text-[10px] text-slate-500 flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${
                    isAvatarSpeaking ? 'bg-blue-600 animate-pulse' : 'bg-slate-300'
                  }`} />
                  {isAvatarSpeaking ? 'STREAMING' : 'IDLE'}
                </span>
              </div>

              {/* Sound Waveform Display */}
              <div className="bg-slate-900 rounded-xl h-20 flex items-center justify-center gap-1 px-4 relative overflow-hidden shadow-inner">
                {isAvatarSpeaking ? (
                  <>
                    <div className="wave-bar w-1 rounded-full bg-blue-500" style={{ animationDelay: '0.0s' }} />
                    <div className="wave-bar w-1 rounded-full bg-blue-400" style={{ animationDelay: '0.15s' }} />
                    <div className="wave-bar w-1 rounded-full bg-blue-500" style={{ animationDelay: '0.3s' }} />
                    <div className="wave-bar w-1 rounded-full bg-blue-400" style={{ animationDelay: '0.45s' }} />
                    <div className="wave-bar w-1 rounded-full bg-blue-500" style={{ animationDelay: '0.2s' }} />
                    <div className="wave-bar w-1 rounded-full bg-blue-400" style={{ animationDelay: '0.35s' }} />
                    <div className="wave-bar w-1 rounded-full bg-blue-500" style={{ animationDelay: '0.1s' }} />
                    <div className="wave-bar w-1 rounded-full bg-blue-400" style={{ animationDelay: '0.25s' }} />
                  </>
                ) : (
                  <div className="flex items-center gap-1.5">
                    {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
                      <div key={i} className="w-1.5 h-1.5 rounded-full bg-slate-700" />
                    ))}
                  </div>
                )}
                
                <span className="absolute bottom-2 right-2.5 font-mono text-[9px] text-slate-500">
                  {isAvatarSpeaking ? 'Web Speech PCM' : 'Standby'}
                </span>
              </div>

              {/* Persona Metadata */}
              <div className="pt-0.5">
                <p className="text-xs font-semibold text-slate-900 leading-tight">{personaMeta.title}</p>
                <p className="text-[11px] text-slate-500 mt-0.5 leading-tight">{personaMeta.subtitle}</p>
              </div>

              <button
                type="button"
                onClick={() => speakQuestion(currentQuestion?.questionText)}
                className="w-full text-xs py-2 px-3 rounded-full border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 font-semibold transition-all flex items-center justify-center gap-1.5 shadow-xs"
              >
                <HiOutlineVolumeUp className="w-3.5 h-3.5 text-slate-500" />
                <span>Replay Question</span>
              </button>
            </div>

            {/* Candidate Video Feed Card */}
            <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-card space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <HiOutlineVideoCamera className="w-3.5 h-3.5 text-slate-500" />
                  Candidate Feed
                </span>
                {webcamStream && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center gap-1 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    MONITORED
                  </span>
                )}
              </div>

              <div className="relative aspect-video rounded-xl bg-slate-950 overflow-hidden border border-slate-200 shadow-xs">
                {webcamStream ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      muted
                      className="w-full h-full object-cover -scale-x-100"
                    />

                    {/* Proctor Alert Overlay */}
                    {proctorWarning && (
                      <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 text-center z-20 border-2 border-red-500/80">
                        <div className="flex flex-col items-center gap-1.5">
                          <HiOutlineExclamation className="w-5 h-5 text-red-400" />
                          <p className="text-xs font-mono font-medium text-red-300">
                            {proctorWarning}
                          </p>
                          <p className="text-[10px] text-slate-400">
                            Maintain center gaze on screen.
                          </p>
                        </div>
                      </div>
                    )}
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-center p-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl">
                    <HiOutlineExclamation className="w-4 h-4 text-slate-400 mb-1" />
                    <p className="text-xs font-medium text-slate-700">Camera Inactive</p>
                    <p className="text-[10px] text-slate-400 mt-0.5">
                      Grant camera permission for gaze verification.
                    </p>
                  </div>
                )}
              </div>
            </div>

          </div>

        </div>
      </main>
    </div>
  );
}
