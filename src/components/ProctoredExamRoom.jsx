import { useState, useEffect, useRef, useCallback } from 'react'
import { AlertTriangle, CheckCircle2, Clock, ShieldAlert, Maximize2, X, Lock, Play } from 'lucide-react'

export default function ProctoredExamRoom({ course, questions = [], onSubmit, onClose }) {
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
      if (examContainerRef.current?.requestFullscreen) {
        examContainerRef.current.requestFullscreen().catch(() => {})
      } else if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen().catch(() => {})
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

      if (!currentlyFS) {
        // Pause exam timer & lock screen
        setIsExamPaused(true)
        setFullscreenViolations((prev) => {
          const nextCount = prev + 1
          setWarningMsg(`⚠️ Fullscreen Warning (${nextCount}/${MAX_VIOLATIONS}): You exited full-screen mode! Exam is paused.`)

          if (nextCount >= MAX_VIOLATIONS) {
            alert(`🚨 Exam Terminated: You exceeded the maximum allowed Full-Screen exit warnings (${MAX_VIOLATIONS}/${MAX_VIOLATIONS}).`)
            handleSubmitFinal(nextCount, tabSwitchViolations)
          }
          return nextCount
        })
      } else {
        // Resumed full screen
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
  }, [tabSwitchViolations, handleSubmitFinal])

  // 3. Tab Switch & Blur Detector (10 Warnings Limit)
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden) {
        setTabSwitchViolations((prev) => {
          const nextCount = prev + 1
          setWarningMsg(`🚨 Anti-Cheating Warning (${nextCount}/${MAX_VIOLATIONS}): Tab switching or window minimization detected!`)

          if (nextCount >= MAX_VIOLATIONS) {
            alert(`🚨 Exam Terminated: You exceeded the maximum allowed Tab Switching warnings (${MAX_VIOLATIONS}/${MAX_VIOLATIONS}).`)
            handleSubmitFinal(fullscreenViolations, nextCount)
          }
          return nextCount
        })
      }
    }

    const handleWindowBlur = () => {
      if (!document.hidden && !isExamPaused) {
        setTabSwitchViolations((prev) => {
          const nextCount = prev + 1
          setWarningMsg(`🚨 Anti-Cheating Warning (${nextCount}/${MAX_VIOLATIONS}): Browser window focus lost!`)

          if (nextCount >= MAX_VIOLATIONS) {
            alert(`🚨 Exam Terminated: You exceeded the maximum allowed Tab Switching warnings (${MAX_VIOLATIONS}/${MAX_VIOLATIONS}).`)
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
  }, [isExamPaused, fullscreenViolations, handleSubmitFinal])

  // 4. Countdown Timer (Pauses when isExamPaused is true)
  useEffect(() => {
    if (isExamPaused) return // Freeze timer when paused!

    if (timeLeft <= 0) {
      alert('⏰ Time expired! Submitting your exam automatically...')
      handleSubmitFinal()
      return
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1)
    }, 1000)

    return () => clearInterval(timer)
  }, [timeLeft, isExamPaused, handleSubmitFinal])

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
      {isExamPaused && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(15, 23, 42, 0.96)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, backdropFilter: 'blur(8px)' }}>
          <div style={{ background: '#1e293b', border: '2px solid #ef4444', borderRadius: 16, padding: '36px 28px', maxWidth: 520, width: '100%', textAlign: 'center', boxShadow: '0 20px 40px rgba(0,0,0,0.6)' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#450a0a', color: '#ef4444', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <Lock size={32} />
            </div>
            <h2 style={{ fontSize: 22, fontWeight: 800, color: '#f8fafc', margin: '0 0 8px 0' }}>Exam Paused — Full-Screen Exited</h2>
            <p style={{ fontSize: 13.5, color: '#94a3b8', lineHeight: 1.5, marginBottom: 20 }}>
              The exam timer and questions are <strong>paused</strong>. To protect exam integrity, you must re-enter full-screen mode to resume your test.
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
              <span>Re-enter Full Screen & Resume Exam</span>
            </button>
          </div>
        </div>
      )}

      {/* Top Banner Bar */}
      <header
        style={{
          padding: '16px 32px',
          background: '#1e293b',
          borderBottom: '1px solid #334155',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 36, height: 36, borderRadius: 10, background: '#be185d', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ffffff' }}>
            <Lock size={20} />
          </div>
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>
              Proctored Exam Room — {course?.course_title || course?.title || 'Assessment'}
            </h2>
            <div style={{ fontSize: 12, color: '#94a3b8' }}>Secured Environment • Anti-Cheating Active</div>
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

          <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer' }}>
            <X size={22} />
          </button>
        </div>
      </header>

      {/* Warning Banner */}
      {warningMsg && (
        <div style={{ background: '#7f1d1d', color: '#fecaca', padding: '10px 32px', fontSize: 13, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid #991b1b' }}>
          <span>{warningMsg}</span>
          <button onClick={() => setWarningMsg('')} style={{ background: 'none', border: 'none', color: '#fecaca', cursor: 'pointer', fontSize: 12 }}>
            Dismiss
          </button>
        </div>
      )}

      {/* Questions Section */}
      <div style={{ flex: 1, overflowY: 'auto', padding: '32px', maxWidth: 900, margin: '0 auto', width: '100%' }}>
        {questions.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 60, color: '#94a3b8' }}>
            No test questions configured for this course. Click submit below to record completion.
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
            {questions.map((q, idx) => {
              const qText = q.question_text || q.question
              const optionsList = [
                { key: 'A', text: q.option_a || (Array.isArray(q.options) ? q.options[0] : null) },
                { key: 'B', text: q.option_b || (Array.isArray(q.options) ? q.options[1] : null) },
                { key: 'C', text: q.option_c || (Array.isArray(q.options) ? q.options[2] : null) },
                { key: 'D', text: q.option_d || (Array.isArray(q.options) ? q.options[3] : null) }
              ].filter(opt => opt.text)

              return (
                <div key={q.id || idx} style={{ background: '#1e293b', border: '1px solid #334155', padding: 24, borderRadius: 14 }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: '#f8fafc', marginBottom: 14 }}>
                    {idx + 1}. {qText}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {optionsList.map((opt) => {
                      const isSelected = answers[q.id] === opt.key
                      return (
                        <label
                          key={opt.key}
                          onClick={() => setAnswers({ ...answers, [q.id]: opt.key })}
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 12,
                            padding: '12px 16px',
                            borderRadius: 8,
                            background: isSelected ? '#3b0764' : '#0f172a',
                            border: `1px solid ${isSelected ? '#c5307b' : '#334155'}`,
                            cursor: 'pointer',
                            color: isSelected ? '#fbcfe8' : '#cbd5e1',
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
                            style={{ accentColor: '#c5307b' }}
                          />
                          <strong style={{ color: '#ffffff' }}>{opt.key}:</strong> {opt.text}
                        </label>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        <div style={{ marginTop: 36, textAlign: 'center', marginBottom: 40 }}>
          <button
            onClick={() => handleSubmitFinal()}
            disabled={submitting}
            style={{
              background: 'linear-gradient(135deg, #c5307b 0%, #9333ea 100%)',
              color: '#ffffff',
              border: 'none',
              padding: '14px 40px',
              borderRadius: 12,
              fontSize: 16,
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: '0 8px 24px rgba(197,48,123,0.4)',
            }}
          >
            {submitting ? 'Submitting Answers...' : 'Submit Proctored Exam'}
          </button>
        </div>
      </div>
    </div>
  )
}
