import { useState, useEffect, useRef, useCallback } from 'react'
import { AlertTriangle, CheckCircle2, Clock, ShieldAlert, Maximize2, X, Lock, Play, Award, Sparkles, RefreshCw, Check, AlertCircle } from 'lucide-react'

export default function ProctoredExamRoom({
  course,
  questions = [],
  isMock = false,
  mockResult = null,
  onSubmit,
  onClose,
  onProceedToFinal,
  onRetakeMock
}) {
  const [answers, setAnswers] = useState({})
  const [fullscreenViolations, setFullscreenViolations] = useState(0)
  const [tabSwitchViolations, setTabSwitchViolations] = useState(0)
  const [warningMsg, setWarningMsg] = useState('')
  const [timeLeft, setTimeLeft] = useState((course?.duration_minutes || 15) * 60)
  const [submitting, setSubmitting] = useState(false)
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isExamPaused, setIsExamPaused] = useState(false)

  const examContainerRef = useRef(null)
  const MAX_VIOLATIONS = 10

  // 1. Enter Full Screen Mode
  const enterFullscreen = () => {
    try {
      const el = examContainerRef.current || document.documentElement
      if (el?.requestFullscreen) {
        el.requestFullscreen().catch(() => {})
      } else if (el?.webkitRequestFullscreen) {
        el.webkitRequestFullscreen().catch(() => {})
      }
    } catch (e) {}
  }

  const handleSubmitFinal = useCallback(async (fsV = fullscreenViolations, tsV = tabSwitchViolations) => {
    if (submitting) return
    setSubmitting(true)
    const totalV = (fsV || 0) + (tsV || 0)
    await onSubmit(answers, totalV)
    setSubmitting(false)
  }, [answers, fullscreenViolations, tabSwitchViolations, submitting, onSubmit])

  // 2. Fullscreen Listener with Exam Pause & 10 Warnings Limit
  useEffect(() => {
    enterFullscreen()

    const handleFSChange = () => {
      const currentlyFS = !!(document.fullscreenElement || document.webkitFullscreenElement)
      setIsFullscreen(currentlyFS)

      if (!currentlyFS && !mockResult) {
        // Pause exam timer & lock screen
        setIsExamPaused(true)
        setFullscreenViolations((prev) => {
          const nextCount = prev + 1
          setWarningMsg(`⚠️ Fullscreen Warning (${nextCount}/${MAX_VIOLATIONS}): You exited full-screen mode! Exam is paused.`)

          if (nextCount >= MAX_VIOLATIONS) {
            alert(`🚨 ${isMock ? 'Mock Exam' : 'Exam'} Terminated: Exceeded maximum allowed Full-Screen exit warnings (${MAX_VIOLATIONS}/${MAX_VIOLATIONS}).`)
            handleSubmitFinal(nextCount, tabSwitchViolations)
          }
          return nextCount
        })
      } else if (currentlyFS) {
        setIsExamPaused(false)
        setWarningMsg('')
      }
    }

    document.addEventListener('fullscreenchange', handleFSChange)
    document.addEventListener('webkitfullscreenchange', handleFSChange)

    return () => {
      document.removeEventListener('fullscreenchange', handleFSChange)
      document.removeEventListener('webkitfullscreenchange', handleFSChange)
    }
  }, [tabSwitchViolations, handleSubmitFinal, mockResult, isMock])

  // 3. Tab Switch & Blur Detector (10 Warnings Limit)
  useEffect(() => {
    if (mockResult) return

    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitchViolations((prev) => {
          const nextCount = prev + 1
          setWarningMsg(`🚨 Anti-Cheating Warning (${nextCount}/${MAX_VIOLATIONS}): Tab switching or window minimization detected!`)

          if (nextCount >= MAX_VIOLATIONS) {
            alert(`🚨 ${isMock ? 'Mock Exam' : 'Exam'} Terminated: Exceeded maximum allowed Tab Switching warnings (${MAX_VIOLATIONS}/${MAX_VIOLATIONS}).`)
            handleSubmitFinal(fullscreenViolations, nextCount)
          }
          return nextCount
        })
      }
    }

    const handleWindowBlur = () => {
      if (!document.hidden && !isExamPaused && !mockResult) {
        setTabSwitchViolations((prev) => {
          const nextCount = prev + 1
          setWarningMsg(`🚨 Anti-Cheating Warning (${nextCount}/${MAX_VIOLATIONS}): Browser window focus lost!`)

          if (nextCount >= MAX_VIOLATIONS) {
            alert(`🚨 ${isMock ? 'Mock Exam' : 'Exam'} Terminated: Exceeded maximum allowed Tab Switching warnings (${MAX_VIOLATIONS}/${MAX_VIOLATIONS}).`)
            handleSubmitFinal(fullscreenViolations, nextCount)
          }
          return nextCount
        })
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('blur', handleWindowBlur)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('blur', handleWindowBlur)
    }
  }, [isExamPaused, fullscreenViolations, handleSubmitFinal, mockResult, isMock])

  // 4. Countdown Timer (Pauses when isExamPaused is true or when mockResult shown)
  useEffect(() => {
    if (isExamPaused || mockResult) return

    if (timeLeft <= 0) {
      alert('⏰ Time expired! Submitting your answers automatically...')
      handleSubmitFinal()
      return
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [timeLeft, isExamPaused, mockResult, handleSubmitFinal])

  // 5. Disable Copy, Paste & Right Click
  useEffect(() => {
    const preventCopy = (e) => {
      e.preventDefault()
      setWarningMsg('⚠️ Copying and pasting is disabled in the proctored exam room.')
    }
    const preventContextMenu = (e) => e.preventDefault()

    document.addEventListener('copy', preventCopy)
    document.addEventListener('paste', preventCopy)
    document.addEventListener('contextmenu', preventContextMenu)

    return () => {
      document.removeEventListener('copy', preventCopy)
      document.removeEventListener('paste', preventCopy)
      document.removeEventListener('contextmenu', preventContextMenu)
    }
  }, [])

  const formatTimer = (seconds) => {
    const m = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`
  }

  return (
    <div
      ref={examContainerRef}
      style={{
        position: 'fixed',
        inset: 0,
        background: '#0f172a',
        color: '#f8fafc',
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        userSelect: 'none',
        overflow: 'hidden'
      }}
    >
      {/* Fullscreen Pause Lock Overlay */}
      {isExamPaused && !mockResult && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.96)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, backdropFilter: 'blur(8px)' }}>
          <div style={{ background: '#1e293b', border: '2px solid #ef4444', borderRadius: 16, padding: '36px 28px', maxWidth: 520, width: '100%', textAlign: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#450a0a', color: '#ef4444', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <Lock size={32} />
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: '#f8fafc', margin: '0 0 8px 0' }}>
              {isMock ? 'Practice Exam Paused' : 'Exam Paused'} — Full-Screen Exited
            </h2>
            <p style={{ fontSize: 13.5, color: '#94a3b8', lineHeight: 1.5, marginBottom: 20 }}>
              The test timer and questions are <strong>paused</strong>. To protect exam integrity and experience true proctored conditions, you must re-enter full-screen mode to resume.
            </p>

            <div style={{ background: '#450a0a', border: '1px solid #7f1d1d', borderRadius: 10, padding: '12px 16px', color: '#fca5a5', fontSize: 13, fontWeight: 700, marginBottom: 24 }}>
              ⚠️ Fullscreen Exit Warnings Used: {fullscreenViolations} / {MAX_VIOLATIONS}
            </div>

            <button
              onClick={enterFullscreen}
              style={{
                background: 'linear-gradient(135deg, #c5307b 0%, #9333ea 100%)',
                color: '#ffffff',
                border: 'none',
                padding: '14px 28px',
                borderRadius: 10,
                fontSize: 15,
                fontWeight: 700,
                cursor: 'pointer',
                width: '100%',
                boxShadow: '0 6px 20px rgba(197,48,123,0.4)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8
              }}
            >
              <Maximize2 size={18} />
              <span>Re-enter Full Screen & Resume Test</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Banner Bar */}
      <header
        style={{
          padding: '16px 32px',
          background: isMock ? 'linear-gradient(90deg, #1e1b4b 0%, #1e293b 100%)' : '#1e293b',
          borderBottom: `1px solid ${isMock ? '#4338ca' : '#334155'}`,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 38, height: 38, borderRadius: 10, background: isMock ? '#4f46e5' : '#be185d', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff' }}>
            {isMock ? <Sparkles size={22} /> : <Lock size={20} />}
          </div>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <h2 style={{ fontSize: 18, fontWeight: 800, margin: 0, color: '#f8fafc' }}>
                {course?.course_title || course?.title || 'Assessment'}
              </h2>
              <span style={{ fontSize: 11, fontWeight: 800, color: isMock ? '#a5b4fc' : '#f472b6', background: isMock ? '#312e81' : '#831843', padding: '2px 8px', borderRadius: 12, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                {isMock ? 'PRACTICE MOCK EXAM — FULL SCREEN PROCTORED SIMULATION' : 'OFFICIAL PROCTORED EXAM'}
              </span>
            </div>
            <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 2 }}>
              {isMock ? 'Full Proctored Experience Exposure • Real-Time Lockdown & Timer Active' : 'Secured Environment • Anti-Cheating Active'}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          {/* Fullscreen Warnings Counter */}
          <div style={{ background: fullscreenViolations > 0 ? '#450a0a' : '#1e1b4b', padding: '6px 12px', borderRadius: 8, border: `1px solid ${fullscreenViolations > 0 ? '#ef4444' : '#6366f1'}`, color: fullscreenViolations > 0 ? '#fca5a5' : '#a5b4fc', fontSize: 12.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldAlert size={15} />
            <span>Fullscreen: {fullscreenViolations}/{MAX_VIOLATIONS}</span>
          </div>

          {/* Tab Violations Counter */}
          <div style={{ background: tabSwitchViolations > 0 ? '#450a0a' : '#1e1b4b', padding: '6px 12px', borderRadius: 8, border: `1px solid ${tabSwitchViolations > 0 ? '#ef4444' : '#6366f1'}`, color: tabSwitchViolations > 0 ? '#fca5a5' : '#a5b4fc', fontSize: 12.5, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
            <ShieldAlert size={15} />
            <span>Tab Switch: {tabSwitchViolations}/{MAX_VIOLATIONS}</span>
          </div>

          {/* Countdown Timer */}
          <div style={{ background: timeLeft < 300 ? '#450a0a' : '#064e3b', padding: '6px 14px', borderRadius: 8, border: `1px solid ${timeLeft < 300 ? '#ef4444' : '#10b981'}`, color: timeLeft < 300 ? '#fca5a5' : '#6ee7b7', fontSize: 15, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Clock size={16} />
            <span>{formatTimer(timeLeft)}</span>
          </div>

          {!isFullscreen && (
            <button className="btn-secondary" onClick={enterFullscreen} style={{ background: '#334155', color: '#ffffff', border: 'none', padding: '6px 12px', borderRadius: 6, fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Maximize2 size={14} /> Full Screen
            </button>
          )}

          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 4 }}>
            <X size={22} />
          </button>
        </div>
      </header>

      {/* Warning Banner */}
      {warningMsg && !mockResult && (
        <div style={{ background: '#7f1d1d', color: '#fecaca', padding: '10px 32px', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #991b1b' }}>
          <span>{warningMsg}</span>
          <button onClick={() => setWarningMsg('')} style={{ background: 'none', border: 'none', color: '#fecaca', cursor: 'pointer', fontSize: 12 }}>
            Dismiss
          </button>
        </div>
      )}

      {/* Main Content Area */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px', maxWidth: 940, margin: '0 auto', width: '100%' }}>
        {/* Mock Exam Result Card Banner inside Fullscreen */}
        {isMock && mockResult && (
          <div style={{
            background: mockResult.passed ? 'linear-gradient(135deg, #064e3b 0%, #022c22 100%)' : 'linear-gradient(135deg, #450a0a 0%, #1e1b4b 100%)',
            border: `2px solid ${mockResult.passed ? '#10b981' : '#f43f5e'}`,
            borderRadius: 16,
            padding: 28,
            marginBottom: 28,
            boxShadow: '0 10px 30px rgba(0,0,0,0.5)',
            display: 'flex',
            flexDirection: 'column',
            gap: 16
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 56, height: 56, borderRadius: '50%', background: mockResult.passed ? '#065f46' : '#881337', color: mockResult.passed ? '#34d399' : '#fb7185', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  {mockResult.passed ? <CheckCircle2 size={36} /> : <AlertCircle size={36} />}
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#ffffff' }}>
                    {mockResult.passed ? '🎉 Practice Mock Test Passed!' : '⚠️ Practice Mock Test Not Passed'}
                  </h3>
                  <div style={{ fontSize: 14, color: mockResult.passed ? '#a7f3d0' : '#fecdd3', marginTop: 4 }}>
                    Your Score: <strong style={{ fontSize: 16, color: '#ffffff' }}>{mockResult.score}%</strong> (Required Pass Mark: {mockResult.pass_mark || 70}%)
                  </div>
                </div>
              </div>

              {mockResult.passed ? (
                <button
                  onClick={onProceedToFinal}
                  style={{
                    background: 'linear-gradient(135deg, #c5307b 0%, #9333ea 100%)',
                    color: '#ffffff',
                    border: 'none',
                    padding: '14px 28px',
                    borderRadius: 12,
                    fontSize: 15,
                    fontWeight: 800,
                    cursor: 'pointer',
                    boxShadow: '0 6px 20px rgba(197,48,123,0.5)',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 10
                  }}
                >
                  <Play size={18} />
                  <span>Proceed to Final Proctored Exam</span>
                </button>
              ) : (
                <button
                  onClick={onRetakeMock}
                  style={{
                    background: '#334155',
                    color: '#ffffff',
                    border: '1px solid #475569',
                    padding: '12px 24px',
                    borderRadius: 10,
                    fontSize: 14,
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 8
                  }}
                >
                  <RefreshCw size={16} />
                  <span>Retake Practice Mock Test</span>
                </button>
              )}
            </div>

            <div style={{ fontSize: 13, color: '#94a3b8', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: 14 }}>
              💡 <strong>Answer Key & Explanation:</strong> Review your choices below to see which questions were answered correctly vs. missed before taking your final assessment.
            </div>
          </div>
        )}

        {/* Questions Cards */}
        {questions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8' }}>
            No questions loaded for this assessment.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {questions.map((q, idx) => {
              const qText = q.question_text || q.question
              const qIdStr = String(q.id)

              // Build options list
              const rawOpts = [
                { key: 'A', index: 0, text: q.option_a || (Array.isArray(q.options) ? q.options[0] : null) },
                { key: 'B', index: 1, text: q.option_b || (Array.isArray(q.options) ? q.options[1] : null) },
                { key: 'C', index: 2, text: q.option_c || (Array.isArray(q.options) ? q.options[2] : null) },
                { key: 'D', index: 3, text: q.option_d || (Array.isArray(q.options) ? q.options[3] : null) }
              ].filter(opt => opt.text)

              const userAns = answers[q.id]
              const correctOpt = mockResult?.correct_answers?.[qIdStr]

              return (
                <div
                  key={q.id || idx}
                  style={{
                    background: '#1e293b',
                    border: '1px solid #334155',
                    padding: 24,
                    borderRadius: 14,
                    boxShadow: '0 4px 12px rgba(0,0,0,0.2)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, gap: 12 }}>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc', lineHeight: 1.4 }}>
                      {idx + 1}. {qText}
                    </div>

                    {/* Mock Result Badge per Question */}
                    {isMock && mockResult && (
                      <div>
                        {String(userAns) === String(correctOpt) || (userAns === 'A' && correctOpt === 0) || (userAns === 'B' && correctOpt === 1) || (userAns === 'C' && correctOpt === 2) || (userAns === 'D' && correctOpt === 3) ? (
                          <span style={{ background: '#065f46', color: '#34d399', padding: '4px 10px', borderRadius: 8, fontSize: 12, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <Check size={14} /> Correct
                          </span>
                        ) : (
                          <span style={{ background: '#881337', color: '#f472b6', padding: '4px 10px', borderRadius: 8, fontSize: 12, fontWeight: 800, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                            <X size={14} /> Incorrect
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {rawOpts.map((opt) => {
                      const isSelected = userAns === opt.key || userAns === opt.index || userAns === String(opt.index)
                      const isCorrect = mockResult && (String(correctOpt) === opt.key || Number(correctOpt) === opt.index)

                      let bg = '#0f172a'
                      let border = '#334155'
                      let textColor = '#cbd5e1'

                      if (isSelected) {
                        bg = '#3b0764'
                        border = '#c5307b'
                        textColor = '#fbcfe8'
                      }

                      if (isMock && mockResult) {
                        if (isCorrect) {
                          bg = '#064e3b'
                          border = '#10b981'
                          textColor = '#a7f3d0'
                        } else if (isSelected && !isCorrect) {
                          bg = '#7f1d1d'
                          border = '#ef4444'
                          textColor = '#fca5a5'
                        }
                      }

                      return (
                        <label
                          key={opt.key}
                          onClick={() => {
                            if (!mockResult) {
                              setAnswers({ ...answers, [q.id]: opt.key })
                            }
                          }}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            padding: '14px 18px',
                            borderRadius: 10,
                            background: bg,
                            border: `1.5px solid ${border}`,
                            cursor: mockResult ? 'default' : 'pointer',
                            color: textColor,
                            fontSize: 14,
                            transition: 'all 0.15s ease'
                          }}
                        >
                          <input
                            type="radio"
                            name={`q_${q.id}`}
                            value={opt.key}
                            checked={isSelected}
                            onChange={() => {}}
                            disabled={!!mockResult}
                            style={{ accentColor: '#c5307b' }}
                          />
                          <strong style={{ color: '#ffffff', minWidth: 20 }}>{opt.key}:</strong>
                          <span style={{ flex: 1 }}>{opt.text}</span>
                          {isMock && mockResult && isCorrect && (
                            <span style={{ fontSize: 11.5, fontWeight: 800, color: '#34d399', background: 'rgba(52,211,153,0.15)', padding: '2px 8px', borderRadius: 6 }}>
                              Correct Option
                            </span>
                          )}
                        </label>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {/* Bottom Action Footer */}
        {!mockResult && (
          <div style={{ marginTop: 36, textAlign: 'center', marginBottom: 40 }}>
            <button
              onClick={() => handleSubmitFinal()}
              disabled={submitting}
              style={{
                background: 'linear-gradient(135deg, #c5307b 0%, #9333ea 100%)',
                color: '#ffffff',
                border: 'none',
                padding: '16px 48px',
                borderRadius: 14,
                fontSize: 16,
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 8px 24px rgba(197,48,123,0.5)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10
              }}
            >
              {submitting ? 'Submitting Test Answers...' : isMock ? 'Submit Practice Mock Test' : 'Submit Final Proctored Exam'}
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
