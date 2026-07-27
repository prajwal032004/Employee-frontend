import { useState, useEffect, useCallback } from 'react'
import {
  Laptop, CheckCircle2, Clock, AlertTriangle, Play, Award,
  LogOut, User, Bell, ChevronRight, Check, X, Shield, Lock, FileText,
  Plus, Edit, Trash2, Eye, Sliders, Users, Video, BarChart2, Save, Sparkles,
  KeyRound, MessageSquare, Send, UserCheck, AlertCircle, Upload, Download
} from 'lucide-react'
import { apiGet, apiPost, apiPut, apiDelete, logout } from '../api/client'
import ProctoredExamRoom from '../components/ProctoredExamRoom'

export default function SmartDesk({ user, onLogout }) {
  const isAdmin = user?.role === 'ADMIN' || user?.role === 'HR'

  const [profile, setProfile] = useState(null)
  const [trainings, setTrainings] = useState([])
  const [courses, setCourses] = useState([])
  const [complianceData, setComplianceData] = useState(null)
  const [employees, setEmployees] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [tab, setTab] = useState(isAdmin ? 'publisher' : 'courses') // Admin: 'publisher', 'assign', 'employees', 'tracker' | Employee: 'courses', 'profile'

  // Video Watching & 85% Gating State
  const [selectedAssignment, setSelectedAssignment] = useState(null)
  const [videoModal, setVideoModal] = useState(false)
  const [adminPreviewCourse, setAdminPreviewCourse] = useState(null)
  const [adminPreviewModal, setAdminPreviewModal] = useState(false)
  const [watchPercent, setWatchPercent] = useState({}) // { [assignmentId]: percent }
  const [comments, setComments] = useState({}) // { [courseId]: [...] }
  const [newCommentText, setNewCommentText] = useState('')
  const [submittingComment, setSubmittingComment] = useState(false)

  // Proctored Exam Room State for Employee
  const [proctoredMode, setProctoredMode] = useState(false)
  const [examQuestions, setExamQuestions] = useState([])

  // Mock Test Practice State for Employee
  const [mockModal, setMockModal] = useState(false)
  const [proctoredMockMode, setProctoredMockMode] = useState(false)
  const [mockQuestions, setMockQuestions] = useState([])
  const [mockAnswers, setMockAnswers] = useState({})
  const [mockResult, setMockResult] = useState(null)
  const [submittingMock, setSubmittingMock] = useState(false)

  // Admin Course Creator State
  const [courseModal, setCourseModal] = useState(false)
  const [editCourseId, setEditCourseId] = useState(null)
  const [courseForm, setCourseForm] = useState({
    title: '',
    category: 'Onboarding',
    video_url: '',
    duration_minutes: 15,
    description: '',
    pass_mark: 70,
    recurrence: 'Once'
  })
  const [savingCourse, setSavingCourse] = useState(false)

  // Admin Assign Course Modal
  const [assignModal, setAssignModal] = useState(false)
  const [assignForm, setAssignForm] = useState({ course_id: '', employee_id: 'ALL', due_days: 14 })
  const [assigning, setAssigning] = useState(false)

  // Admin Question Builder State
  const [selectedCourseForQuestions, setSelectedCourseForQuestions] = useState(null)
  const [questionModal, setQuestionModal] = useState(false)
  const [courseQuestionsList, setCourseQuestionsList] = useState([])
  const [loadingQuestions, setLoadingQuestions] = useState(false)
  const [savingQuestion, setSavingQuestion] = useState(false)
  const [quizCsvFile, setQuizCsvFile] = useState(null)
  const [importingQuizCsv, setImportingQuizCsv] = useState(false)
  const [questionForm, setQuestionForm] = useState({
    question_text: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_option: 'A'
  })

  // Admin Employee Management State
  const [addEmpModal, setAddEmpModal] = useState(false)
  const [csvModal, setCsvModal] = useState(false)
  const [csvFile, setCsvFile] = useState(null)
  const [importingCsv, setImportingCsv] = useState(false)
  const [empForm, setEmpForm] = useState({
    employee_code: '',
    name: '',
    email: '',
    phone: '',
    designation: '',
    department: '',
    location: '',
    date_of_joining: '',
    status: 'Active'
  })
  const [savingEmp, setSavingEmp] = useState(false)
  const [credsModal, setCredsModal] = useState(false)
  const [activeCreds, setActiveCreds] = useState(null)

  // Employee Profile Form
  const [form, setForm] = useState({ name: '', phone: '', designation: '', department: '', location: '', password: '' })
  const [savingProfile, setSavingProfile] = useState(false)

  // Compliance Tracker Filters & View Mode
  const [complianceEmpFilter, setComplianceEmpFilter] = useState('ALL')
  const [complianceSearch, setComplianceSearch] = useState('')
  const [complianceViewMode, setComplianceViewMode] = useState('grouped')

  const loadData = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      if (!isAdmin) {
        const p = await apiGet('/employees/me').catch(() => null)
        if (p) {
          setProfile(p)
          setForm({
            name: p.name || user?.name || '',
            phone: p.phone || '',
            designation: p.designation || '',
            department: p.department || '',
            location: p.location || '',
            password: ''
          })
        }
        const tr = await apiGet('/training/my-trainings').catch(() => [])
        const trList = Array.isArray(tr) ? tr : tr.items || []
        setTrainings(trList)

        // Initial watch percent map
        const wp = {}
        trList.forEach((t) => {
          wp[t.id] = t.watched_percent || (t.status === 'Completed' || t.status === 'Passed' ? 100 : 0)
        })
        setWatchPercent(wp)
      } else {
        // Admin Data
        const crs = await apiGet('/training/courses').catch(() => [])
        setCourses(Array.isArray(crs) ? crs : crs.items || [])

        const comp = await apiGet('/training/compliance').catch(() => null)
        setComplianceData(comp)

        const emps = await apiGet('/employees').catch(() => [])
        setEmployees(Array.isArray(emps) ? emps : emps.items || emps.data || [])
      }
    } catch (err) {
      setError(err.message || 'Failed to load Smart Desk data.')
    } finally {
      setLoading(false)
    }
  }, [user, isAdmin])

  useEffect(() => {
    loadData()
  }, [loadData])

  // Load Course Comments
  const loadComments = async (courseId) => {
    try {
      const res = await apiGet(`/training/courses/${courseId}/comments`).catch(() => [])
      setComments((prev) => ({ ...prev, [courseId]: res }))
    } catch (e) {}
  }

  const handlePostComment = async (courseId) => {
    if (!newCommentText.trim()) return
    setSubmittingComment(true)
    try {
      await apiPost(`/training/courses/${courseId}/comments`, { text: newCommentText })
      setNewCommentText('')
      loadComments(courseId)
    } catch (err) {
      alert('Failed to post comment: ' + err.message)
    } finally {
      setSubmittingComment(false)
    }
  }

  // Admin Course Assignment
  const handleAutoAssignAll = async () => {
    if (!courses || courses.length === 0) return alert('No active training courses published yet. Please publish a course first.')
    try {
      let totalAssigned = 0
      for (const c of courses) {
        const res = await apiPost('/training/assign', { course_id: c.id, all_employees: true, due_days: 14 })
        totalAssigned += (res?.assignments_created !== undefined ? res.assignments_created : (res?.data?.assignments_created || 0))
      }
      alert(`Auto-assignment complete! Created ${totalAssigned} training assignment(s).`)
      loadData()
    } catch (err) {
      alert('Auto-assign error: ' + err.message)
    }
  }

  // Quiz Question Manager Handlers
  const openQuizModal = async (course) => {
    setSelectedCourseForQuestions(course)
    setQuestionModal(true)
    setLoadingQuestions(true)
    try {
      const res = await apiGet(`/training/courses/${course.id}/questions`)
      const list = res.data !== undefined ? res.data : (Array.isArray(res) ? res : [])
      setCourseQuestionsList(list)
    } catch (err) {
      console.error('Failed to load quiz questions:', err)
      setCourseQuestionsList([])
    } finally {
      setLoadingQuestions(false)
    }
  }

  const handleAddQuestion = async (e) => {
    e.preventDefault()
    if (!selectedCourseForQuestions) return
    setSavingQuestion(true)
    try {
      await apiPost(`/training/courses/${selectedCourseForQuestions.id}/questions`, questionForm)
      alert('Quiz Question added to bank successfully!')
      setQuestionForm({ question_text: '', option_a: '', option_b: '', option_c: '', option_d: '', correct_option: 'A' })
      const res = await apiGet(`/training/courses/${selectedCourseForQuestions.id}/questions`)
      const list = res.data !== undefined ? res.data : (Array.isArray(res) ? res : [])
      setCourseQuestionsList(list)
      loadData()
    } catch (err) {
      alert('Failed to add quiz question: ' + err.message)
    } finally {
      setSavingQuestion(false)
    }
  }

  // Download Quiz CSV Template
  const downloadQuizCsvTemplate = () => {
    const header = "question_text,option_a,option_b,option_c,option_d,correct_option"
    const rows = [
      '"What is the primary purpose of data encryption?","To protect data confidentiality","To increase data size","To slow down processing","To delete old data","A"',
      '"Which protocol is used for secure web browsing?","FTP","HTTP","HTTPS","SMTP","C"',
      '"What should you do if you suspect a phishing email?","Click all links to verify","Forward to IT Security team","Reply to the sender","Delete your email account","B"'
    ]
    const csvText = header + "\n" + rows.join("\n")
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "quiz_questions_template.csv"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  // Bulk CSV Upload for Quiz Questions
  const handleQuizCsvUpload = async () => {
    if (!quizCsvFile || !selectedCourseForQuestions) return alert('Please select a CSV file to upload.')
    setImportingQuizCsv(true)
    try {
      const formData = new FormData()
      formData.append('file', quizCsvFile)

      const token = localStorage.getItem('smartdesk_token') || ''
      const apiBase = import.meta.env.VITE_API_URL || '/api'
      const res = await fetch(`${apiBase}/training/courses/${selectedCourseForQuestions.id}/questions/import`, {
        method: 'POST',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: formData
      })
      const rawText = await res.text().catch(() => '')
      let data = {}
      try {
        data = rawText ? JSON.parse(rawText) : {}
      } catch (e) {
        data = {}
      }
      const resultObj = data.data !== undefined ? data.data : data

      if (!res.ok) throw new Error(resultObj.message || resultObj.error || (rawText ? `Server Error (${res.status}): ${rawText.slice(0, 150)}` : 'CSV import failed.'))

      const inserted = resultObj.inserted || 0
      alert(`Bulk Import Complete! Added ${inserted} quiz questions from CSV.`)
      setQuizCsvFile(null)

      // Refresh questions list
      const qRes = await apiGet(`/training/courses/${selectedCourseForQuestions.id}/questions`)
      const list = qRes.data !== undefined ? qRes.data : (Array.isArray(qRes) ? qRes : [])
      setCourseQuestionsList(list)
      loadData()
    } catch (err) {
      alert('Quiz CSV Upload Error: ' + err.message)
    } finally {
      setImportingQuizCsv(false)
    }
  }

  const handleAssignCourseSubmit = async (e) => {
    e.preventDefault()
    if (!assignForm.course_id) return alert('Please select a training course.')
    setAssigning(true)
    try {
      const payload = {
        course_id: Number(assignForm.course_id),
        due_days: Number(assignForm.due_days || 14),
        all_employees: assignForm.employee_id === 'ALL',
        ...(assignForm.employee_id !== 'ALL' ? { employee_id: Number(assignForm.employee_id) } : {})
      }
      const res = await apiPost('/training/assign', payload)
      alert(res.message || 'Course assigned successfully! In-app notifications delivered.')
      setAssignModal(false)
      loadData()
    } catch (err) {
      alert('Failed to assign course: ' + err.message)
    } finally {
      setAssigning(false)
    }
  }

  // Admin Add Employee
  const handleSaveEmployee = async (e) => {
    e.preventDefault()
    setSavingEmp(true)
    try {
      const res = await apiPost('/employees', empForm)
      alert('Employee created successfully!')
      setAddEmpModal(false)
      setEmpForm({ employee_code: '', name: '', email: '', phone: '', designation: '', department: '', location: '', date_of_joining: '', status: 'Active' })
      if (res?.credentials || res?.data?.credentials) {
        setActiveCreds(res?.credentials || res?.data?.credentials)
        setCredsModal(true)
      }
      loadData()
    } catch (err) {
      alert('Failed to save employee: ' + err.message)
    } finally {
      setSavingEmp(false)
    }
  }

  // Bulk CSV / Excel Upload Handler
  const downloadCsvTemplate = () => {
    const csvContent = "data:text/csv;charset=utf-8,employee_code,name,email,phone,designation,department,location,date_of_joining,status\nEMP1012,Amit Kulkarni,amit.kulkarni@company.com,9876543221,System Administrator,IT Infrastructure,Bengaluru,2025-05-09,Active\nEMP1013,Priya Menon,priya.menon@company.com,9876543222,Senior Software Engineer,Software Development,Bengaluru,2025-06-01,Active"
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement("a")
    link.setAttribute("href", encodedUri)
    link.setAttribute("download", "employee_import_template.csv")
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleCsvUpload = async (e) => {
    e.preventDefault()
    if (!csvFile) return alert('Please select a CSV or Excel file to upload.')
    setImportingCsv(true)
    try {
      const formData = new FormData()
      formData.append('file', csvFile)

      const token = localStorage.getItem('smartdesk_token') || ''
      const apiBase = import.meta.env.VITE_API_URL || '/api'
      const valRes = await fetch(`${apiBase}/employees/import/validate`, {
        method: 'POST',
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: formData
      })
      const valRawText = await valRes.text().catch(() => '')
      let valData = {}
      try {
        valData = valRawText ? JSON.parse(valRawText) : {}
      } catch (e) {
        valData = {}
      }

      const resultObj = valData.data !== undefined ? valData.data : valData
      const validRows = resultObj.valid_rows || resultObj.valid || []

      if (!valRes.ok || validRows.length === 0) {
        throw new Error(resultObj.message || resultObj.error || (valRawText ? `Server Error (${valRes.status}): ${valRawText.slice(0, 150)}` : 'No valid employee rows found in file.'))
      }

      const commitRes = await apiPost('/employees/import/commit', {
        filename: csvFile.name,
        valid_rows: validRows
      })

      const inserted = commitRes.inserted !== undefined ? commitRes.inserted : (commitRes.data?.inserted || validRows.length)
      alert(`Bulk Import Complete! Created ${inserted} employee records and generated portal login credentials.`)
      setCsvModal(false)
      setCsvFile(null)
      loadData()
    } catch (err) {
      alert('CSV Upload Error: ' + err.message)
    } finally {
      setImportingCsv(false)
    }
  }

  const handleFetchCreds = async (emp) => {
    try {
      const res = await apiGet(`/employees/${emp.id}/credentials`)
      setActiveCreds(res)
      setCredsModal(true)
    } catch (err) {
      alert('Failed to fetch credentials: ' + err.message)
    }
  }

  // Admin Course Publishing & Editing
  const openAddCourse = () => {
    setEditCourseId(null)
    setCourseForm({ title: '', category: 'Onboarding', video_url: '', duration_minutes: 15, description: '', pass_mark: 70, recurrence: 'Once' })
    setCourseModal(true)
  }

  const openEditCourse = (c) => {
    setEditCourseId(c.id)
    setCourseForm({
      title: c.title || '',
      category: c.category || 'Onboarding',
      video_url: c.video_url || '',
      duration_minutes: c.duration_minutes || 15,
      description: c.description || '',
      pass_mark: c.pass_mark || 70,
      recurrence: c.recurrence || 'Once'
    })
    setCourseModal(true)
  }

  const handleDeleteCourse = async (cid) => {
    if (!window.confirm('Are you sure you want to deactivate/delete this course?')) return
    try {
      await apiDelete(`/training/courses/${cid}`)
      alert('Course deleted successfully!')
      loadData()
    } catch (err) {
      alert('Failed to delete course: ' + err.message)
    }
  }

  const handleSaveCourse = async (e) => {
    e.preventDefault()
    setSavingCourse(true)
    try {
      if (editCourseId) {
        await apiPut(`/training/courses/${editCourseId}`, courseForm)
        alert('Course updated successfully!')
      } else {
        await apiPost('/training/courses', courseForm)
        alert('New Training Course published successfully!')
      }
      setCourseModal(false)
      setEditCourseId(null)
      setCourseForm({ title: '', category: 'Onboarding', video_url: '', duration_minutes: 15, description: '', pass_mark: 70, recurrence: 'Once' })
      loadData()
    } catch (err) {
      alert('Failed to save course: ' + err.message)
    } finally {
      setSavingCourse(false)
    }
  }

  // Open Video Player Modal for Employee
  const openVideoModal = (assignment) => {
    setSelectedAssignment(assignment)
    setVideoModal(true)
    const courseId = assignment.course_id || assignment.id
    loadComments(courseId)
  }

  // Launch Practice Mock Test (85% Video Gated) - Full Screen Proctored Simulation
  const openMockModal = async (assignment) => {
    const currentP = watchPercent[assignment.id] || (assignment.status === 'Completed' ? 100 : 0)
    if (currentP < 85 && assignment.status !== 'Completed' && assignment.status !== 'Passed') {
      return alert(`🔒 Practice Test Locked: You must watch at least 85% of the video before taking the mock test. (Current: ${Math.round(currentP)}%)`)
    }
    setSelectedAssignment(assignment)
    setMockAnswers({})
    setMockResult(null)
    try {
      const res = await apiGet(`/training/mock-exam/${assignment.id}`)
      setMockQuestions(res.questions || [])
      setProctoredMockMode(true)
    } catch (err) {
      alert('Failed to load practice test questions: ' + err.message)
    }
  }

  const handleMockSubmit = async (answersSubmitted) => {
    if (!selectedAssignment) return
    setSubmittingMock(true)
    try {
      const payload = answersSubmitted || mockAnswers
      const res = await apiPost(`/training/mock-exam/${selectedAssignment.id}/submit`, { answers: payload })
      setMockResult(res)
      loadData()
    } catch (err) {
      alert('Mock test submission error: ' + err.message)
    } finally {
      setSubmittingMock(false)
    }
  }

  // Launch Proctored Final Exam (Gated by 85% Video Watch & Mock Test Pass)
  const startExam = async (assignment) => {
    const currentP = watchPercent[assignment.id] || (assignment.status === 'Completed' ? 100 : 0)
    if (currentP < 85 && assignment.status !== 'Completed' && assignment.status !== 'Passed') {
      return alert(`🔒 Exam Locked: You must watch at least 85% of the video before entering the proctored exam. (Current: ${Math.round(currentP)}%)`)
    }
    const isMockPassed = assignment.mock_passed || assignment.status === 'Completed' || assignment.status === 'Passed'
    if (!isMockPassed) {
      return alert(`🔒 Exam Locked: You must complete and pass the Mock Practice Test before entering the final proctored exam!`)
    }
    setSelectedAssignment(assignment)
    try {
      const res = await apiGet(`/training/exam/${assignment.id}`)
      setExamQuestions(res.questions || [])
      setProctoredMode(true)
    } catch (err) {
      alert('Failed to load exam questions: ' + err.message)
    }
  }

  const handleExamSubmit = async (answers, violations) => {
    if (!selectedAssignment) return
    try {
      const res = await apiPost(`/training/exam/${selectedAssignment.id}/submit`, { answers, violations })
      alert(`Exam Submitted! Verdict: ${res.verdict || 'Passed'} (${res.score}%)`)
      setProctoredMode(false)
      loadData()
    } catch (err) {
      alert('Exam submission error: ' + err.message)
    }
  }

  const handleUpdateProfile = async (e) => {
    e.preventDefault()
    setSavingProfile(true)
    try {
      const res = await apiPut('/employees/me', form)
      setProfile(res)
      setForm((prev) => ({ ...prev, password: '' }))
      alert('Profile details updated successfully!')
    } catch (err) {
      alert('Failed to update profile: ' + err.message)
    } finally {
      setSavingProfile(false)
    }
  }

  // Compliance Tracker View Component
  const renderComplianceTracker = () => {
    const rawMatrix = complianceData?.matrix || complianceData?.data?.matrix || (Array.isArray(complianceData) ? complianceData : [])

    const filteredMatrix = rawMatrix.filter((item) => {
      const matchesEmp = complianceEmpFilter === 'ALL' || item.employee_code === complianceEmpFilter
      const q = complianceSearch.toLowerCase().trim()
      const matchesSearch = !q || (
        (item.employee_name && item.employee_name.toLowerCase().includes(q)) ||
        (item.employee_code && item.employee_code.toLowerCase().includes(q)) ||
        (item.course_title && item.course_title.toLowerCase().includes(q))
      )
      return matchesEmp && matchesSearch
    })

    const groupedMap = {}
    filteredMatrix.forEach((item) => {
      const key = item.employee_code || item.employee_name
      if (!groupedMap[key]) {
        groupedMap[key] = {
          employee_name: item.employee_name,
          employee_code: item.employee_code,
          assignments: []
        }
      }
      groupedMap[key].assignments.push(item)
    })
    const groupedList = Object.values(groupedMap)

    const uniqueEmpsMap = {}
    rawMatrix.forEach((item) => {
      if (item.employee_code) {
        uniqueEmpsMap[item.employee_code] = item.employee_name
      }
    })

    return (
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: '#0f172a' }}>Employee Training Compliance Tracker</h2>
            <p style={{ fontSize: 13.5, color: '#64748b', marginTop: 2 }}>Real-time completion matrix tracking which employees have passed training vs. pending.</p>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 20, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', background: '#ffffff', padding: 14, borderRadius: 12, border: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', gap: 12, flex: 1, minWidth: 280, flexWrap: 'wrap', alignItems: 'center' }}>
            {/* Employee Filter Dropdown Menu */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: '#475569' }}>Filter Employee:</span>
              <select
                className="input"
                value={complianceEmpFilter}
                onChange={(e) => setComplianceEmpFilter(e.target.value)}
                style={{ width: 220, height: 38, fontSize: 13, padding: '4px 10px' }}
              >
                <option value="ALL">All Employees ({Object.keys(uniqueEmpsMap).length})</option>
                {Object.entries(uniqueEmpsMap).map(([code, name]) => (
                  <option key={code} value={code}>
                    {name} ({code})
                  </option>
                ))}
              </select>
            </div>

            {/* Search Box */}
            <input
              type="text"
              className="input"
              placeholder="Search employee or course..."
              value={complianceSearch}
              onChange={(e) => setComplianceSearch(e.target.value)}
              style={{ width: 220, height: 38, fontSize: 13 }}
            />
          </div>

          {/* View Mode Toggle: Grouped by Employee vs Flat Table */}
          <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', padding: 3, borderRadius: 8 }}>
            <button
              onClick={() => setComplianceViewMode('grouped')}
              style={{
                padding: '5px 12px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                background: complianceViewMode === 'grouped' ? '#ffffff' : 'transparent',
                color: complianceViewMode === 'grouped' ? '#7c3aed' : '#64748b',
                boxShadow: complianceViewMode === 'grouped' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
              }}
            >
              Grouped by Employee
            </button>
            <button
              onClick={() => setComplianceViewMode('table')}
              style={{
                padding: '5px 12px',
                borderRadius: 6,
                border: 'none',
                fontSize: 12.5,
                fontWeight: 700,
                cursor: 'pointer',
                background: complianceViewMode === 'table' ? '#ffffff' : 'transparent',
                color: complianceViewMode === 'table' ? '#7c3aed' : '#64748b',
                boxShadow: complianceViewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
              }}
            >
              Flat Matrix View
            </button>
          </div>
        </div>

        {rawMatrix.length === 0 ? (
          <div className="card" style={{ padding: '36px 20px', textAlign: 'center', color: '#64748b' }}>
            <div style={{ fontWeight: 800, fontSize: 16, color: '#0f172a', marginBottom: 4 }}>No Training Compliance Records Found</div>
            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16 }}>Courses must be assigned to employees to generate real-time compliance tracking matrix.</p>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
              <button className="btn-primary" onClick={() => setAssignModal(true)} style={{ padding: '8px 16px', fontSize: 13 }}>
                <UserCheck size={16} /> Choose Course to Assign
              </button>
              <button className="btn-secondary" onClick={handleAutoAssignAll} style={{ padding: '8px 16px', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                <Sparkles size={16} color="#7c3aed" /> <span>Auto-Assign All Published Courses to All Employees</span>
              </button>
            </div>
          </div>
        ) : complianceViewMode === 'grouped' ? (
          /* Grouped by Employee View */
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {groupedList.map((empGroup) => {
              const completed = empGroup.assignments.filter(a => a.status === 'Completed' || a.status === 'Passed').length
              const total = empGroup.assignments.length
              const isAllDone = completed === total

              return (
                <div key={empGroup.employee_code} className="card" style={{ padding: 20 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, paddingBottom: 12, borderBottom: '1px solid #e2e8f0', flexWrap: 'wrap', gap: 10 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{ width: 42, height: 42, borderRadius: '50%', background: isAllDone ? '#f0fdf4' : '#eff6ff', color: isAllDone ? '#16a34a' : '#2563eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: 16 }}>
                        {empGroup.employee_name[0]}
                      </div>
                      <div>
                        <strong style={{ fontSize: 16, color: '#0f172a', display: 'block' }}>{empGroup.employee_name}</strong>
                        <span style={{ fontSize: 12, color: '#64748b' }}>Employee Code: <strong>{empGroup.employee_code}</strong></span>
                      </div>
                    </div>

                    <div>
                      <span className={`badge ${isAllDone ? 'badge-green' : 'badge-amber'}`} style={{ fontSize: 13, padding: '6px 12px' }}>
                        {completed} / {total} Courses Completed ({Math.round((completed / total) * 100)}%)
                      </span>
                    </div>
                  </div>

                  <div style={{ background: '#f8fafc', borderRadius: 8, overflow: 'hidden', border: '1px solid #e2e8f0' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, textAlign: 'left' }}>
                      <thead>
                        <tr style={{ background: '#f1f5f9', color: '#475569', fontWeight: 700, fontSize: 11.5, textTransform: 'uppercase' }}>
                          <th style={{ padding: '10px 16px' }}>Assigned Course</th>
                          <th style={{ padding: '10px 16px' }}>Due Date</th>
                          <th style={{ padding: '10px 16px' }}>Mock Test</th>
                          <th style={{ padding: '10px 16px' }}>Exam Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {empGroup.assignments.map((asg) => (
                          <tr key={asg.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                            <td style={{ padding: '12px 16px', fontWeight: 600, color: '#0f172a' }}>{asg.course_title}</td>
                            <td style={{ padding: '12px 16px', color: '#64748b' }}>{asg.due_date || '—'}</td>
                            <td style={{ padding: '12px 16px' }}>
                              <span className={`badge ${asg.mock_passed ? 'badge-green' : 'badge-amber'}`}>
                                {asg.mock_passed ? 'Mock Passed ✓' : 'Mock Pending'}
                              </span>
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                              <span className={`badge ${asg.status === 'Completed' || asg.status === 'Passed' ? 'badge-green' : 'badge-amber'}`}>
                                {asg.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )
            })}
          </div>
        ) : (
          /* Flat Matrix Table View */
          <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5, textAlign: 'left' }}>
              <thead>
                <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: 700, fontSize: 12, textTransform: 'uppercase' }}>
                  <th style={{ padding: '14px 20px' }}>Employee</th>
                  <th style={{ padding: '14px 20px' }}>Assigned Course</th>
                  <th style={{ padding: '14px 20px' }}>Due Date</th>
                  <th style={{ padding: '14px 20px' }}>Mock Test</th>
                  <th style={{ padding: '14px 20px' }}>Exam Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredMatrix.map((row, idx) => (
                  <tr key={idx} style={{ borderBottom: '1px solid #e2e8f0' }}>
                    <td style={{ padding: '14px 20px', fontWeight: 600 }}>
                      {row.employee_name}
                      <div style={{ fontSize: 11, color: '#94a3b8' }}>{row.employee_code}</div>
                    </td>
                    <td style={{ padding: '14px 20px' }}>{row.course_title}</td>
                    <td style={{ padding: '14px 20px', color: '#64748b' }}>{row.due_date || '—'}</td>
                    <td style={{ padding: '14px 20px' }}>
                      <span className={`badge ${row.mock_passed ? 'badge-green' : 'badge-amber'}`}>
                        {row.mock_passed ? 'Mock Passed ✓' : 'Mock Pending'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 20px' }}>
                      <span className={`badge ${row.status === 'Completed' || row.status === 'Passed' ? 'badge-green' : 'badge-amber'}`}>
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    )
  }

  // Computed employee KPI counts
  const completedCount = trainings.filter(t => t.status === 'Completed' || t.status === 'Passed').length
  const pendingCount = trainings.filter(t => t.status !== 'Completed' && t.status !== 'Passed').length

  return (
    <div style={{ minHeight: '100vh', background: '#f8fafc' }}>
      {/* Proctored Anti-Cheating Exam Room Fullscreen Overlay */}
      {proctoredMode && (
        <ProctoredExamRoom
          course={selectedAssignment}
          questions={examQuestions}
          isMock={false}
          onSubmit={handleExamSubmit}
          onClose={() => setProctoredMode(false)}
        />
      )}

      {/* Practice Mock Exam Fullscreen Overlay */}
      {proctoredMockMode && selectedAssignment && (
        <ProctoredExamRoom
          course={selectedAssignment}
          questions={mockQuestions}
          isMock={true}
          mockResult={mockResult}
          onSubmit={handleMockSubmit}
          onClose={() => {
            setProctoredMockMode(false)
            setMockModal(false)
            setMockResult(null)
          }}
          onProceedToFinal={() => {
            setProctoredMockMode(false)
            setMockModal(false)
            setMockResult(null)
            startExam({ ...selectedAssignment, mock_passed: true })
          }}
          onRetakeMock={() => {
            setMockAnswers({})
            setMockResult(null)
          }}
        />
      )}

      {/* Header Bar */}
      <header
        style={{
          background: '#ffffff',
          borderBottom: '1px solid #e2e8f0',
          padding: '14px 32px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          position: 'sticky',
          top: 0,
          zIndex: 100,
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <img src="https://smartdesk.mpcholdinggroup.com/static/media/MPC_Logos.a18c8f830b6cadd171cd.jpg" alt="MPC Logo" style={{ height: '40px', width: 'auto', objectFit: 'contain' }} />
          <div>
            <strong style={{ fontSize: 18, color: '#0f172a', fontWeight: 800 }}>Smart Desk</strong>
            <span style={{ fontSize: 12, color: '#64748b', marginLeft: 8, fontWeight: 500 }}>
              {isAdmin ? 'Admin Course Publisher & Compliance Studio' : 'Employee Training Portal'}
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
          {/* Navigation Tabs */}
          <div style={{ display: 'flex', gap: 4, background: '#f1f5f9', padding: 4, borderRadius: 8 }}>
            {isAdmin ? (
              <>
                <button
                  onClick={() => setTab('publisher')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: tab === 'publisher' ? '#ffffff' : 'transparent',
                    color: tab === 'publisher' ? '#7c3aed' : '#64748b',
                    boxShadow: tab === 'publisher' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                  }}
                >
                  Course Publisher
                </button>
                <button
                  onClick={() => setTab('employees')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: tab === 'employees' ? '#ffffff' : 'transparent',
                    color: tab === 'employees' ? '#7c3aed' : '#64748b',
                    boxShadow: tab === 'employees' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                  }}
                >
                  Employee Records
                </button>
                <button
                  onClick={() => setTab('tracker')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: tab === 'tracker' ? '#ffffff' : 'transparent',
                    color: tab === 'tracker' ? '#7c3aed' : '#64748b',
                    boxShadow: tab === 'tracker' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                  }}
                >
                  Compliance Tracker
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={() => setTab('courses')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: tab === 'courses' ? '#ffffff' : 'transparent',
                    color: tab === 'courses' ? '#c5307b' : '#64748b',
                    boxShadow: tab === 'courses' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                  }}
                >
                  Assigned Trainings
                </button>
                <button
                  onClick={() => setTab('profile')}
                  style={{
                    padding: '6px 14px',
                    borderRadius: 6,
                    border: 'none',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                    background: tab === 'profile' ? '#ffffff' : 'transparent',
                    color: tab === 'profile' ? '#c5307b' : '#64748b',
                    boxShadow: tab === 'profile' ? '0 1px 3px rgba(0,0,0,0.08)' : 'none'
                  }}
                >
                  My Profile
                </button>
              </>
            )}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingLeft: 16, borderLeft: '1px solid #e2e8f0' }}>
            <div style={{ width: 36, height: 36, borderRadius: '50%', background: isAdmin ? '#f5f3ff' : '#fbcfe8', color: isAdmin ? '#7c3aed' : '#be185d', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: 14 }}>
              {(user?.name || 'A')[0]}
            </div>
            <div>
              <div style={{ fontSize: 13, fontWeight: 700, color: '#0f172a' }}>{user?.name || 'User'}</div>
              <div style={{ fontSize: 11, color: '#64748b', textTransform: 'uppercase', fontWeight: 600 }}>{user?.role}</div>
            </div>
            <button
              onClick={() => { logout(); onLogout() }}
              title="Sign Out"
              style={{ border: 'none', background: 'none', cursor: 'pointer', color: '#94a3b8', marginLeft: 8 }}
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 20px' }}>
        {isAdmin ? (
          /* ==================== ADMIN STUDIO VIEWS ==================== */
          <div>
            {tab === 'publisher' ? (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                  <div>
                    <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: '#0f172a' }}>Published Training Courses</h2>
                    <p style={{ fontSize: 13.5, color: '#64748b', marginTop: 2 }}>Create, publish and assign video courses and exam questions to employees.</p>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button className="btn-secondary" onClick={() => setAssignModal(true)}>
                      <UserCheck size={16} /> Assign Course to Employees
                    </button>
                    <button className="btn-primary" onClick={() => setCourseModal(true)}>
                      <Plus size={16} /> Publish New Course
                    </button>
                  </div>
                </div>

                {/* Published Courses Cards */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 20 }}>
                  {courses.map((c) => (
                    <div key={c.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <span className="badge badge-purple">{c.category || 'Training'}</span>
                        <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>Pass Mark: {c.pass_mark || 70}%</span>
                      </div>
                      <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: '#0f172a' }}>{c.title}</h3>
                      <p style={{ fontSize: 13, color: '#64748b', lineHeight: 1.5, flex: 1 }}>
                        {c.description || 'Mandatory training module for employee onboarding and compliance.'}
                      </p>

                      {c.video_url && (
                        <div style={{ fontSize: 12, color: '#2563eb', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <Video size={14} /> Video Stream Attached
                        </div>
                      )}

                      <div style={{ display: 'flex', gap: 6, paddingTop: 12, borderTop: '1px solid #e2e8f0', flexWrap: 'wrap' }}>
                        <button
                          className="btn-secondary"
                          style={{ padding: '6px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          title="Preview Video in Pop-up Modal"
                          onClick={() => { setAdminPreviewCourse(c); setAdminPreviewModal(true) }}
                        >
                          <Eye size={14} color="#7c3aed" /> <span>Preview</span>
                        </button>
                        <button
                          className="btn-secondary"
                          style={{ flex: 1, minWidth: 110, padding: '6px 10px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                          onClick={() => openQuizModal(c)}
                        >
                          <Plus size={14} /> Quiz ({c.question_count || 0})
                        </button>
                        <button
                          className="btn-secondary"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          title="Edit Course"
                          onClick={() => openEditCourse(c)}
                        >
                          <Edit size={14} />
                        </button>
                        <button
                          className="btn-secondary"
                          style={{ padding: '6px 10px', fontSize: 12, color: '#ef4444' }}
                          title="Delete Course"
                          onClick={() => handleDeleteCourse(c.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : tab === 'employees' ? (
              /* Admin Employees Directory Tab */
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 12 }}>
                  <div>
                    <h2 style={{ fontSize: 22, fontWeight: 800, margin: 0, color: '#0f172a' }}>Employee Directory & Credentials</h2>
                    <p style={{ fontSize: 13.5, color: '#64748b', marginTop: 2 }}>Manage workforce records and generate Smart Desk portal credentials.</p>
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button className="btn-secondary" onClick={() => setCsvModal(true)} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <FileText size={16} color="#7c3aed" /> <span>Upload Bulk CSV / Excel</span>
                    </button>
                    <button className="btn-primary" onClick={() => setAddEmpModal(true)}>
                      <Plus size={16} /> Add Employee Record
                    </button>
                  </div>
                </div>

                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                  <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13.5, textAlign: 'left' }}>
                    <thead>
                      <tr style={{ background: '#f8fafc', borderBottom: '1px solid #e2e8f0', color: '#64748b', fontWeight: 700, fontSize: 12, textTransform: 'uppercase' }}>
                        <th style={{ padding: '14px 18px' }}>Employee Code</th>
                        <th style={{ padding: '14px 18px' }}>Name & Email</th>
                        <th style={{ padding: '14px 18px' }}>Designation / Dept</th>
                        <th style={{ padding: '14px 18px' }}>Location</th>
                        <th style={{ padding: '14px 18px' }}>DOJ</th>
                        <th style={{ padding: '14px 18px' }}>Status</th>
                        <th style={{ padding: '14px 18px' }}>Credentials Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {employees.map((emp) => (
                        <tr key={emp.id} style={{ borderBottom: '1px solid #e2e8f0' }}>
                          <td style={{ padding: '14px 18px', fontWeight: 700, color: '#0f172a' }}>{emp.employee_code}</td>
                          <td style={{ padding: '14px 18px' }}>
                            <div style={{ fontWeight: 600, color: '#0f172a' }}>{emp.name}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>{emp.email} {emp.phone ? `• ${emp.phone}` : ''}</div>
                          </td>
                          <td style={{ padding: '14px 18px' }}>
                            <div style={{ fontWeight: 600, color: '#334155', fontSize: 13 }}>{emp.designation || '—'}</div>
                            <div style={{ fontSize: 11, color: '#64748b' }}>{emp.department || 'Unassigned'}</div>
                          </td>
                          <td style={{ padding: '14px 18px', color: '#64748b', fontSize: 13 }}>{emp.location || '—'}</td>
                          <td style={{ padding: '14px 18px', color: '#64748b', fontSize: 12.5 }}>{emp.date_of_joining || '—'}</td>
                          <td style={{ padding: '14px 18px' }}>
                            <span className={`badge ${emp.status === 'Active' ? 'badge-green' : 'badge-amber'}`} style={{ fontSize: 11 }}>
                              {emp.status || 'Active'}
                            </span>
                          </td>
                          <td style={{ padding: '14px 18px' }}>
                            <button
                              className="btn-secondary"
                              style={{ padding: '6px 12px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                              onClick={() => handleFetchCreds(emp)}
                            >
                              <KeyRound size={14} /> Get Login Credentials
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              /* Compliance Tracker View for Admin */
              renderComplianceTracker()
            )}
          </div>
        ) : (
          /* ==================== EMPLOYEE PORTAL VIEWS ==================== */
          <div>
            {/* KPI Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 28 }}>
              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb' }}>
                  <Award size={22} />
                </div>
                <div>
                  <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 500 }}>Assigned Courses</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#0f172a' }}>{trainings.length}</div>
                </div>
              </div>

              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: '#f0fdf4', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#16a34a' }}>
                  <CheckCircle2 size={22} />
                </div>
                <div>
                  <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 500 }}>Completed</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#16a34a' }}>{completedCount}</div>
                </div>
              </div>

              <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, background: pendingCount > 0 ? '#fffbeb' : '#f8fafc', display: 'flex', alignItems: 'center', justifyContent: 'center', color: pendingCount > 0 ? '#d97706' : '#64748b' }}>
                  <Clock size={22} />
                </div>
                <div>
                  <div style={{ fontSize: 12.5, color: '#64748b', fontWeight: 500 }}>Pending Action</div>
                  <div style={{ fontSize: 22, fontWeight: 800, color: pendingCount > 0 ? '#d97706' : '#0f172a' }}>{pendingCount}</div>
                </div>
              </div>
            </div>

            {tab === 'courses' ? (
              <div>
                <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 16, color: '#0f172a' }}>Required Training Modules</h2>

                {loading ? (
                  <div style={{ textAlign: 'center', padding: 40, color: '#64748b' }}>Loading assigned trainings...</div>
                ) : trainings.length === 0 ? (
                  <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
                    <CheckCircle2 size={48} style={{ color: '#16a34a', margin: '0 auto 12px auto' }} />
                    <h3 style={{ fontSize: 18, fontWeight: 700, margin: 0 }}>All Caught Up!</h3>
                    <p style={{ fontSize: 14, color: '#64748b', marginTop: 4 }}>You currently have no mandatory training assignments pending.</p>
                  </div>
                ) : (
                  <div style={{ display: 'grid', gap: 20 }}>
                    {trainings.map((t) => {
                      const isDone = t.status === 'Completed' || t.status === 'Passed'
                      const wp = watchPercent[t.id] || (isDone ? 100 : 0)
                      const isUnlocked = wp >= 85 || isDone
                      const courseId = t.course_id || t.id

                      return (
                        <div key={t.id} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
                          <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start', flexWrap: 'wrap' }}>
                            <div style={{ width: 48, height: 48, borderRadius: 12, background: isDone ? '#f0fdf4' : '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: isDone ? '#16a34a' : '#2563eb', flexShrink: 0 }}>
                              {isDone ? <CheckCircle2 size={24} /> : <Play size={24} />}
                            </div>

                            <div style={{ flex: 1, minWidth: 220 }}>
                              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                                <h3 style={{ fontSize: 17, fontWeight: 700, margin: 0, color: '#0f172a' }}>
                                  {t.course_title || t.title || 'Assigned Training Course'}
                                </h3>
                                <span className={`badge ${isDone ? 'badge-green' : 'badge-amber'}`}>
                                  {t.status || 'Assigned'}
                                </span>
                              </div>
                              <p style={{ fontSize: 13, color: '#64748b', marginTop: 4, lineHeight: 1.4 }}>
                                {t.description || 'Watch the training module video and take the proctored test to complete this requirement.'}
                              </p>

                              {/* 3-Step Course Pipeline Badges */}
                              <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                                <div style={{ fontSize: 11.5, padding: '4px 10px', borderRadius: 6, background: isUnlocked ? '#f0fdf4' : '#fffbe5', color: isUnlocked ? '#166534' : '#b45309', border: `1px solid ${isUnlocked ? '#bbf7d0' : '#fde68a'}`, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <Video size={13} /> Step 1: Video {isUnlocked ? '✓ Passed' : `(${Math.round(wp)}%)`}
                                </div>
                                <div style={{ fontSize: 11.5, padding: '4px 10px', borderRadius: 6, background: (t.mock_passed || isDone) ? '#f0fdf4' : (isUnlocked ? '#f3e8ff' : '#f1f5f9'), color: (t.mock_passed || isDone) ? '#166534' : (isUnlocked ? '#6b21a8' : '#64748b'), border: `1px solid ${(t.mock_passed || isDone) ? '#bbf7d0' : (isUnlocked ? '#d8b4fe' : '#e2e8f0')}`, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <FileText size={13} /> Step 2: Mock Test {(t.mock_passed || isDone) ? '✓ Passed' : (isUnlocked ? 'Ready' : '🔒 Locked')}
                                </div>
                                <div style={{ fontSize: 11.5, padding: '4px 10px', borderRadius: 6, background: isDone ? '#f0fdf4' : ((t.mock_passed) ? '#eff6ff' : '#f1f5f9'), color: isDone ? '#166534' : ((t.mock_passed) ? '#1d4ed8' : '#64748b'), border: `1px solid ${isDone ? '#bbf7d0' : ((t.mock_passed) ? '#bfdbfe' : '#e2e8f0')}`, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}>
                                  <Shield size={13} /> Step 3: Final Exam {isDone ? '✓ Completed' : ((t.mock_passed) ? 'Ready' : '🔒 Locked')}
                                </div>
                              </div>

                              {/* Video Watch Progress Bar */}
                              <div style={{ marginTop: 10, background: '#f1f5f9', borderRadius: 6, padding: '8px 12px', border: '1px solid #e2e8f0' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 600, marginBottom: 4 }}>
                                  <span style={{ color: '#475569' }}>Video Watch Progress</span>
                                  <span style={{ color: isUnlocked ? '#16a34a' : '#d97706' }}>{Math.round(wp)}% (85% required)</span>
                                </div>
                                <div style={{ height: 6, background: '#cbd5e1', borderRadius: 3, overflow: 'hidden' }}>
                                  <div style={{ height: '100%', width: `${Math.min(100, wp)}%`, background: isUnlocked ? 'linear-gradient(90deg, #10b981 0%, #059669 100%)' : 'linear-gradient(90deg, #f59e0b 0%, #d97706 100%)', transition: 'width 0.3s ease' }} />
                                </div>
                              </div>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 190 }}>
                              {t.video_url && (
                                <button
                                  className="btn-secondary"
                                  onClick={() => openVideoModal(t)}
                                  style={{ padding: '8px 14px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
                                >
                                  <Video size={15} color="#c5307b" />
                                  <span>1. Watch Video</span>
                                </button>
                              )}

                              {!isDone ? (
                                <>
                                  <button
                                    className="btn-secondary"
                                    onClick={() => openMockModal(t)}
                                    style={{
                                      padding: '8px 14px',
                                      fontSize: 12.5,
                                      display: 'inline-flex',
                                      alignItems: 'center',
                                      justifyContent: 'center',
                                      gap: 6,
                                      borderColor: (t.mock_passed) ? '#22c55e' : (isUnlocked ? '#9333ea' : '#cbd5e1'),
                                      color: (t.mock_passed) ? '#166534' : (isUnlocked ? '#7c3aed' : '#94a3b8'),
                                      background: (t.mock_passed) ? '#f0fdf4' : (isUnlocked ? '#f3e8ff' : '#f8fafc'),
                                      fontWeight: 600
                                    }}
                                  >
                                    <FileText size={15} />
                                    <span>{t.mock_passed ? '2. Mock Test Passed ✓' : (isUnlocked ? '2. Take Mock Test' : '2. Mock Test (Locked)')}</span>
                                  </button>

                                  <button
                                    className="btn-primary"
                                    onClick={() => startExam(t)}
                                    style={{
                                      padding: '8px 14px',
                                      fontSize: 12.5,
                                      justifyContent: 'center',
                                      opacity: (isUnlocked && t.mock_passed) ? 1 : 0.65,
                                      cursor: (isUnlocked && t.mock_passed) ? 'pointer' : 'not-allowed',
                                      background: (isUnlocked && t.mock_passed) ? 'linear-gradient(135deg, #c5307b 0%, #9333ea 100%)' : '#94a3b8'
                                    }}
                                  >
                                    {(isUnlocked && t.mock_passed) ? <Play size={15} /> : <Lock size={15} />}
                                    <span>{(isUnlocked && t.mock_passed) ? '3. Enter Final Exam' : (isUnlocked ? '3. Final Exam (Pass Mock First)' : '3. Final Exam (Locked)')}</span>
                                  </button>
                                </>
                              ) : (
                                <button className="btn-secondary" disabled style={{ opacity: 0.8, justifyContent: 'center', padding: '8px 14px', fontSize: 12, color: '#15803d', borderColor: '#86efac', background: '#f0fdf4', fontWeight: 700 }}>
                                  <Check size={15} /> Exam Passed & Completed
                                </button>
                              )}
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* Profile Details View */
              <div className="card" style={{ maxWidth: 640, margin: '0 auto' }}>
                <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 8 }}>
                  <User size={20} color="#c5307b" /> Employee Profile Details
                </h2>

                <form onSubmit={handleUpdateProfile} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <div>
                    <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Full Name</label>
                    <input
                      type="text"
                      className="input"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      required
                    />
                  </div>

                  <div>
                    <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Phone Number</label>
                    <input
                      type="text"
                      className="input"
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Designation</label>
                    <input
                      type="text"
                      className="input"
                      value={form.designation}
                      onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Department</label>
                    <input
                      type="text"
                      className="input"
                      value={form.department}
                      onChange={(e) => setForm({ ...form, department: e.target.value })}
                    />
                  </div>

                  <div>
                    <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Work Location</label>
                    <input
                      type="text"
                      className="input"
                      value={form.location}
                      onChange={(e) => setForm({ ...form, location: e.target.value })}
                    />
                  </div>

                  <button type="submit" className="btn-primary" disabled={savingProfile} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
                    {savingProfile ? 'Saving...' : 'Save Profile Changes'}
                  </button>
                </form>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Admin Assign Course Modal */}
      {assignModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div className="card" style={{ maxWidth: 500, width: '100%', padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Assign Training Course</h3>
              <button onClick={() => setAssignModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleAssignCourseSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Select Training Course</label>
                <select
                  className="input"
                  value={assignForm.course_id}
                  onChange={(e) => setAssignForm({ ...assignForm, course_id: e.target.value })}
                  required
                >
                  <option value="">-- Choose Course --</option>
                  {courses.map((c) => (
                    <option key={c.id} value={c.id}>{c.title} ({c.category})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Assign To Employee</label>
                <select
                  className="input"
                  value={assignForm.employee_id}
                  onChange={(e) => setAssignForm({ ...assignForm, employee_id: e.target.value })}
                  required
                >
                  <option value="ALL">All Active Employees (Bulk Assignment)</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.name} ({emp.employee_code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Due In (Days)</label>
                <input
                  type="number"
                  className="input"
                  value={assignForm.due_days}
                  onChange={(e) => setAssignForm({ ...assignForm, due_days: Number(e.target.value) })}
                  min={1}
                />
              </div>

              <button type="submit" className="btn-primary" disabled={assigning} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
                {assigning ? 'Assigning & Delivering Notifications...' : 'Assign Course'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Admin Add Employee Modal */}
      {addEmpModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div className="card" style={{ maxWidth: 540, width: '100%', padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Add Employee Record</h3>
              <button onClick={() => setAddEmpModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEmployee} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Employee Code *</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. EMP1012"
                    value={empForm.employee_code}
                    onChange={(e) => setEmpForm({ ...empForm, employee_code: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Full Name *</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Amit Kulkarni"
                    value={empForm.name}
                    onChange={(e) => setEmpForm({ ...empForm, name: e.target.value })}
                    required
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Email Address *</label>
                  <input
                    type="email"
                    className="input"
                    placeholder="amit.kulkarni@company.com"
                    value={empForm.email}
                    onChange={(e) => setEmpForm({ ...empForm, email: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Phone Number</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="e.g. 9876543221"
                    value={empForm.phone}
                    onChange={(e) => setEmpForm({ ...empForm, phone: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Designation</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="System Administrator"
                    value={empForm.designation}
                    onChange={(e) => setEmpForm({ ...empForm, designation: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Department</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="IT Infrastructure"
                    value={empForm.department}
                    onChange={(e) => setEmpForm({ ...empForm, department: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Location</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Bengaluru"
                    value={empForm.location}
                    onChange={(e) => setEmpForm({ ...empForm, location: e.target.value })}
                  />
                </div>
                <div>
                  <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Date of Joining (DOJ)</label>
                  <input
                    type="date"
                    className="input"
                    value={empForm.date_of_joining}
                    onChange={(e) => setEmpForm({ ...empForm, date_of_joining: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Employment Status</label>
                <select
                  className="input"
                  value={empForm.status}
                  onChange={(e) => setEmpForm({ ...empForm, status: e.target.value })}
                >
                  <option value="Active">Active</option>
                  <option value="On Leave">On Leave</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              <button type="submit" className="btn-primary" disabled={savingEmp} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
                {savingEmp ? 'Saving Record...' : 'Create Employee Record & Generate Credentials'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Admin Manage Quiz Questions Modal */}
      {questionModal && selectedCourseForQuestions && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div className="card" style={{ maxWidth: 680, width: '100%', padding: 28, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, borderBottom: '1px solid #e2e8f0', paddingBottom: 12 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                  Manage Quiz Questions — {selectedCourseForQuestions.title}
                </h3>
                <p style={{ fontSize: 12.5, color: '#64748b', margin: '2px 0 0 0' }}>
                  Add multiple choice questions for the proctored exit exam.
                </p>
              </div>
              <button onClick={() => { setQuestionModal(false); setSelectedCourseForQuestions(null) }} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            {/* Existing Questions List */}
            <div style={{ marginBottom: 24 }}>
              <h4 style={{ fontSize: 14, fontWeight: 700, color: '#475569', marginBottom: 10 }}>
                Existing Questions ({courseQuestionsList.length})
              </h4>
              {loadingQuestions ? (
                <div style={{ fontSize: 13, color: '#64748b', padding: 12 }}>Loading questions...</div>
              ) : courseQuestionsList.length === 0 ? (
                <div style={{ background: '#f8fafc', padding: 14, borderRadius: 8, fontSize: 13, color: '#64748b', border: '1px dashed #cbd5e1' }}>
                  No custom questions added yet. (Fallback assessment questions will be used automatically until custom questions are added).
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {courseQuestionsList.map((q, idx) => (
                    <div key={q.id || idx} style={{ background: '#f8fafc', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }}>
                      <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 6 }}>
                        {idx + 1}. {q.question_text || q.question}
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 12, color: '#475569' }}>
                        <div>A: {q.option_a || (Array.isArray(q.options) ? q.options[0] : '')}</div>
                        <div>B: {q.option_b || (Array.isArray(q.options) ? q.options[1] : '')}</div>
                        <div>C: {q.option_c || (Array.isArray(q.options) ? q.options[2] : '')}</div>
                        <div>D: {q.option_d || (Array.isArray(q.options) ? q.options[3] : '')}</div>
                      </div>
                      <div style={{ marginTop: 6, fontSize: 11, color: '#16a34a', fontWeight: 700 }}>
                        Correct Choice: Option {q.correct_option !== undefined ? (typeof q.correct_option === 'number' ? ['A','B','C','D'][q.correct_option] : q.correct_option) : 'A'}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Add New Question Form */}
            <form onSubmit={handleAddQuestion} style={{ display: 'flex', flexDirection: 'column', gap: 12, background: '#faf5ff', border: '1px solid #e9d5ff', padding: 16, borderRadius: 12 }}>
              <h4 style={{ fontSize: 14, fontWeight: 800, color: '#7c3aed', margin: 0 }}>+ Add New Quiz Question</h4>

              <div>
                <label style={{ fontWeight: 600, fontSize: 12.5, display: 'block', marginBottom: 4, color: '#334155' }}>Question Text</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. What is the standard protocol for data encryption?"
                  value={questionForm.question_text}
                  onChange={(e) => setQuestionForm({ ...questionForm, question_text: e.target.value })}
                  required
                  style={{ fontSize: 13 }}
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontWeight: 600, fontSize: 12, display: 'block', marginBottom: 4, color: '#334155' }}>Option A</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Option A text"
                    value={questionForm.option_a}
                    onChange={(e) => setQuestionForm({ ...questionForm, option_a: e.target.value })}
                    required
                    style={{ fontSize: 12.5 }}
                  />
                </div>
                <div>
                  <label style={{ fontWeight: 600, fontSize: 12, display: 'block', marginBottom: 4, color: '#334155' }}>Option B</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Option B text"
                    value={questionForm.option_b}
                    onChange={(e) => setQuestionForm({ ...questionForm, option_b: e.target.value })}
                    required
                    style={{ fontSize: 12.5 }}
                  />
                </div>
                <div>
                  <label style={{ fontWeight: 600, fontSize: 12, display: 'block', marginBottom: 4, color: '#334155' }}>Option C</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Option C text"
                    value={questionForm.option_c}
                    onChange={(e) => setQuestionForm({ ...questionForm, option_c: e.target.value })}
                    required
                    style={{ fontSize: 12.5 }}
                  />
                </div>
                <div>
                  <label style={{ fontWeight: 600, fontSize: 12, display: 'block', marginBottom: 4, color: '#334155' }}>Option D</label>
                  <input
                    type="text"
                    className="input"
                    placeholder="Option D text"
                    value={questionForm.option_d}
                    onChange={(e) => setQuestionForm({ ...questionForm, option_d: e.target.value })}
                    required
                    style={{ fontSize: 12.5 }}
                  />
                </div>
              </div>

              <div>
                <label style={{ fontWeight: 600, fontSize: 12.5, display: 'block', marginBottom: 4, color: '#334155' }}>Select Correct Option</label>
                <select
                  className="input"
                  value={questionForm.correct_option}
                  onChange={(e) => setQuestionForm({ ...questionForm, correct_option: e.target.value })}
                  style={{ width: '100%', height: 38, fontSize: 13 }}
                >
                  <option value="A">Option A</option>
                  <option value="B">Option B</option>
                  <option value="C">Option C</option>
                  <option value="D">Option D</option>
                </select>
              </div>

              <button type="submit" className="btn-primary" disabled={savingQuestion} style={{ marginTop: 6, justifyContent: 'center' }}>
                {savingQuestion ? 'Saving Question...' : 'Save Question to Bank'}
              </button>
            </form>

            {/* Bulk CSV Import Section */}
            <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', padding: 18, borderRadius: 12, marginTop: 16 }}>
              <h4 style={{ fontSize: 14, fontWeight: 800, color: '#15803d', margin: '0 0 6px 0', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Upload size={16} /> Bulk Import Quiz Questions via CSV
              </h4>
              <p style={{ fontSize: 12, color: '#475569', margin: '0 0 12px 0', lineHeight: 1.5 }}>
                Upload a CSV or Excel file with columns: <strong>question_text, option_a, option_b, option_c, option_d, correct_option</strong>. Download the template below for the exact format.
              </p>

              <button
                type="button"
                onClick={downloadQuizCsvTemplate}
                style={{
                  background: 'none', border: '1px solid #16a34a', color: '#16a34a', borderRadius: 8,
                  padding: '7px 14px', fontSize: 12.5, fontWeight: 700, cursor: 'pointer', marginBottom: 12,
                  display: 'inline-flex', alignItems: 'center', gap: 6
                }}
              >
                <Download size={14} /> Download CSV Template
              </button>

              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <input
                  type="file"
                  accept=".csv,.xlsx,.xls"
                  onChange={(e) => setQuizCsvFile(e.target.files?.[0] || null)}
                  style={{ flex: 1, fontSize: 12.5 }}
                  id="quiz-csv-upload-input"
                />
                <button
                  type="button"
                  onClick={handleQuizCsvUpload}
                  disabled={!quizCsvFile || importingQuizCsv}
                  className="btn-primary"
                  style={{ fontSize: 12.5, padding: '8px 16px', opacity: (!quizCsvFile || importingQuizCsv) ? 0.5 : 1 }}
                >
                  {importingQuizCsv ? 'Importing...' : 'Upload & Import'}
                </button>
              </div>
              {quizCsvFile && (
                <div style={{ marginTop: 8, fontSize: 12, color: '#334155' }}>
                  Selected: <strong>{quizCsvFile.name}</strong> ({(quizCsvFile.size / 1024).toFixed(1)} KB)
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Admin Bulk CSV / Excel Upload Modal */}
      {csvModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div className="card" style={{ maxWidth: 540, width: '100%', padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>Bulk Import Employees via CSV / Excel</h3>
              <button onClick={() => setCsvModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <p style={{ fontSize: 13, color: '#64748b', marginBottom: 16, lineHeight: 1.5 }}>
              Upload a <strong>CSV or Excel spreadsheet</strong> containing employee records. Smart Desk will automatically register workforce records and generate portal login credentials for everyone.
            </p>

            <form onSubmit={handleCsvUpload} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: '#f8fafc', border: '2px dashed #cbd5e1', borderRadius: 12, padding: '24px 16px', textAlign: 'center' }}>
                <FileText size={36} color="#7c3aed" style={{ marginBottom: 8 }} />
                <div style={{ fontSize: 13.5, fontWeight: 700, color: '#0f172a', marginBottom: 4 }}>
                  {csvFile ? csvFile.name : 'Select or Drag CSV / Excel file here'}
                </div>
                <span style={{ fontSize: 12, color: '#94a3b8', display: 'block', marginBottom: 14 }}>
                  Supports .csv, .xlsx, .xls files
                </span>

                <input
                  type="file"
                  accept=".csv,.xlsx,.xls,.txt"
                  onChange={(e) => setCsvFile(e.target.files[0] || null)}
                  style={{ display: 'block', margin: '0 auto', fontSize: 12.5 }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: 8 }}>
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={downloadCsvTemplate}
                  style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4 }}
                >
                  <Sparkles size={14} color="#7c3aed" /> <span>Download CSV Template</span>
                </button>

                <button type="submit" className="btn-primary" disabled={importingCsv || !csvFile}>
                  {importingCsv ? 'Importing Employees...' : 'Upload & Process CSV'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Credentials Display Modal */}
      {credsModal && activeCreds && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div className="card" style={{ maxWidth: 480, width: '100%', padding: 28, textAlign: 'center' }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', background: '#f5f3ff', color: '#7c3aed', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <KeyRound size={28} />
            </div>
            <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>Employee Portal Credentials</h3>
            <p style={{ fontSize: 13, color: '#64748b', marginTop: 4, marginBottom: 20 }}>
              Send these login credentials to <strong>{activeCreds.name}</strong> to access Smart Desk training.
            </p>

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 16, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 10, fontSize: 13.5, marginBottom: 24 }}>
              <div>
                <span style={{ color: '#64748b', fontSize: 12, display: 'block' }}>Employee Code</span>
                <strong style={{ fontSize: 15, color: '#0f172a' }}>{activeCreds.employee_code}</strong>
              </div>
              <div>
                <span style={{ color: '#64748b', fontSize: 12, display: 'block' }}>Temporary Password</span>
                <strong style={{ fontSize: 15, color: '#c5307b', fontFamily: 'monospace' }}>{activeCreds.password || activeCreds.temp_password || 'Emp@00012026'}</strong>
              </div>
            </div>

            <button className="btn-primary" onClick={() => setCredsModal(false)} style={{ width: '100%', justifyContent: 'center' }}>
              Done & Close
            </button>
          </div>
        </div>
      )}

      {/* Admin Course Publisher Modal */}
      {courseModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div className="card" style={{ maxWidth: 540, width: '100%', padding: 28 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Publish New Training Course</h3>
              <button onClick={() => setCourseModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveCourse} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Course Title</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Information Security & Compliance 2026"
                  value={courseForm.title}
                  onChange={(e) => setCourseForm({ ...courseForm, title: e.target.value })}
                  required
                />
              </div>

              <div>
                <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Category</label>
                <input
                  type="text"
                  className="input"
                  placeholder="e.g. Compliance / Technical / Safety"
                  value={courseForm.category}
                  onChange={(e) => setCourseForm({ ...courseForm, category: e.target.value })}
                />
              </div>

              <div>
                <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Video Stream URL</label>
                <input
                  type="url"
                  className="input"
                  placeholder="https://youtube.com/watch?v=... or MP4 link"
                  value={courseForm.video_url}
                  onChange={(e) => setCourseForm({ ...courseForm, video_url: e.target.value })}
                />
              </div>

              <div>
                <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Pass Mark (%)</label>
                <input
                  type="number"
                  className="input"
                  value={courseForm.pass_mark}
                  onChange={(e) => setCourseForm({ ...courseForm, pass_mark: Number(e.target.value) })}
                  min={50}
                  max={100}
                />
              </div>

              <div>
                <label style={{ fontWeight: 600, fontSize: 13, display: 'block', marginBottom: 6 }}>Description</label>
                <textarea
                  className="input"
                  rows={3}
                  placeholder="Describe what employees will learn in this course..."
                  value={courseForm.description}
                  onChange={(e) => setCourseForm({ ...courseForm, description: e.target.value })}
                />
              </div>

              <button type="submit" className="btn-primary" disabled={savingCourse} style={{ width: '100%', justifyContent: 'center', marginTop: 8 }}>
                {savingCourse ? 'Publishing...' : 'Publish Course'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Employee Video Player Pop-up Modal */}
      {videoModal && selectedAssignment && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div className="card" style={{ maxWidth: 780, width: '100%', padding: 24, maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                  {selectedAssignment.course_title || selectedAssignment.title}
                </h3>
                <span style={{ fontSize: 12, color: '#64748b' }}>Video Module • Watch to update progress</span>
              </div>
              <button onClick={() => setVideoModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={22} />
              </button>
            </div>

            {/* Video Stream Player */}
            {selectedAssignment.video_url && (
              <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, background: '#000', borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
                <iframe
                  src={selectedAssignment.video_url.includes('youtube.com') ? selectedAssignment.video_url.replace('watch?v=', 'embed/') : selectedAssignment.video_url}
                  title="Training Video"
                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
                  allowFullScreen
                />
              </div>
            )}

            {/* Real-time Watch Progress Bar */}
            <div style={{ background: '#f8fafc', padding: 14, borderRadius: 12, border: '1px solid #e2e8f0', marginBottom: 16 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 700, marginBottom: 6 }}>
                <span style={{ color: '#475569' }}>Watched Progress</span>
                <span style={{ color: '#c5307b' }}>{Math.round(watchPercent[selectedAssignment.id] || 0)}% Watched</span>
              </div>
              <div style={{ height: 8, background: '#e2e8f0', borderRadius: 4, overflow: 'hidden' }}>
                <div style={{ height: '100%', width: `${Math.min(100, watchPercent[selectedAssignment.id] || 0)}%`, background: 'linear-gradient(90deg, #c5307b 0%, #9333ea 100%)', transition: 'width 0.3s ease' }} />
              </div>
            </div>

            {/* Course Discussion & Notes inside Modal */}
            <div style={{ background: '#f8fafc', padding: 16, borderRadius: 12, border: '1px solid #e2e8f0' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                <strong style={{ fontSize: 13.5, color: '#0f172a', display: 'flex', alignItems: 'center', gap: 6 }}>
                  <MessageSquare size={16} color="#c5307b" /> Course Discussion & Notes
                </strong>
                <button className="btn-secondary" style={{ padding: '4px 10px', fontSize: 11.5 }} onClick={() => loadComments(selectedAssignment.course_id || selectedAssignment.id)}>
                  Load Comments
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                <input
                  type="text"
                  className="input"
                  placeholder="Type your notes or questions about this course..."
                  value={newCommentText}
                  onChange={(e) => setNewCommentText(e.target.value)}
                  style={{ height: 38, fontSize: 13 }}
                />
                <button
                  className="btn-primary"
                  style={{ padding: '0 16px', height: 38 }}
                  onClick={() => handlePostComment(selectedAssignment.course_id || selectedAssignment.id)}
                  disabled={submittingComment}
                >
                  <Send size={14} />
                </button>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {comments[selectedAssignment.course_id || selectedAssignment.id]?.length > 0 ? (
                  comments[selectedAssignment.course_id || selectedAssignment.id].map((c) => (
                    <div key={c.id} style={{ background: '#ffffff', padding: 12, borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 13 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                        <strong style={{ color: '#0f172a' }}>{c.author}</strong>
                        <span style={{ fontSize: 11, color: '#94a3b8' }}>{c.created_at}</span>
                      </div>
                      <p style={{ color: '#475569', margin: 0, lineHeight: 1.4 }}>{c.text}</p>
                    </div>
                  ))
                ) : (
                  <div style={{ fontSize: 12.5, color: '#94a3b8', fontStyle: 'italic' }}>
                    No notes or comments yet. Post your first thought above!
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Admin Video Preview Modal */}
      {adminPreviewModal && adminPreviewCourse && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div className="card" style={{ maxWidth: 740, width: '100%', padding: 24 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                Preview Course Stream: {adminPreviewCourse.title}
              </h3>
              <button onClick={() => setAdminPreviewModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>
                <X size={22} />
              </button>
            </div>

            {adminPreviewCourse.video_url ? (
              <div style={{ position: 'relative', paddingBottom: '56.25%', height: 0, background: '#000', borderRadius: 12, overflow: 'hidden', marginBottom: 16 }}>
                <iframe
                  src={adminPreviewCourse.video_url.includes('youtube.com') ? adminPreviewCourse.video_url.replace('watch?v=', 'embed/') : adminPreviewCourse.video_url}
                  title={adminPreviewCourse.title}
                  style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
                  allowFullScreen
                />
              </div>
            ) : (
              <div style={{ padding: 32, textAlign: 'center', background: '#f8fafc', borderRadius: 12, color: '#64748b', marginBottom: 16 }}>
                No video URL attached to this course.
              </div>
            )}

            <div style={{ fontSize: 13, color: '#475569' }}>
              <strong>Description:</strong> {adminPreviewCourse.description || 'No description provided.'}
            </div>
          </div>
        </div>
      )}

      {/* Mock Test Practice Modal */}
      {mockModal && selectedAssignment && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div className="card" style={{ maxWidth: 780, width: '100%', maxHeight: '90vh', display: 'flex', flexDirection: 'column', padding: 24, overflow: 'hidden', background: '#ffffff', borderRadius: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, paddingBottom: 12, borderBottom: '1px solid #e2e8f0' }}>
              <div>
                <span style={{ fontSize: 11, fontWeight: 800, color: '#7c3aed', background: '#f3e8ff', padding: '3px 10px', borderRadius: 20, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                  Step 2: Practice Mock Test
                </span>
                <h3 style={{ margin: '6px 0 0 0', fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
                  {selectedAssignment.course_title}
                </h3>
              </div>
              <button onClick={() => setMockModal(false)} style={{ border: 'none', background: 'none', cursor: 'pointer', padding: 4 }}>
                <X size={22} color="#64748b" />
              </button>
            </div>

            {mockResult && (
              <div style={{
                background: mockResult.passed ? '#f0fdf4' : '#fff1f2',
                border: `1px solid ${mockResult.passed ? '#bbf7d0' : '#fecdd3'}`,
                borderRadius: 12,
                padding: 16,
                marginBottom: 16,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                flexWrap: 'wrap',
                gap: 12
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {mockResult.passed ? <CheckCircle2 size={28} color="#16a34a" /> : <AlertCircle size={28} color="#e11d48" />}
                  <div>
                    <strong style={{ fontSize: 16, color: mockResult.passed ? '#166534' : '#9f1239', display: 'block' }}>
                      {mockResult.passed ? 'Mock Test Passed! 🎉' : 'Mock Test Not Passed'}
                    </strong>
                    <div style={{ fontSize: 13, color: mockResult.passed ? '#15803d' : '#be123c', marginTop: 2 }}>
                      Your Score: <strong>{mockResult.score}%</strong> (Required: {mockResult.pass_mark}%)
                    </div>
                  </div>
                </div>

                {mockResult.passed ? (
                  <button
                    className="btn-primary"
                    onClick={() => {
                      setMockModal(false)
                      startExam(selectedAssignment)
                    }}
                    style={{ padding: '9px 18px', fontSize: 13, background: 'linear-gradient(135deg, #c5307b 0%, #9333ea 100%)', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                  >
                    <Play size={16} /> Proceed to Final Proctored Exam
                  </button>
                ) : (
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      setMockAnswers({})
                      setMockResult(null)
                    }}
                    style={{ padding: '8px 16px', fontSize: 13, color: '#be123c', borderColor: '#fecdd3', background: '#ffffff' }}
                  >
                    Retake Mock Test
                  </button>
                )}
              </div>
            )}

            <div style={{ flex: 1, overflowY: 'auto', paddingRight: 6, display: 'flex', flexDirection: 'column', gap: 20 }}>
              <div style={{ fontSize: 13, color: '#475569', background: '#f8fafc', padding: 14, borderRadius: 10, border: '1px solid #e2e8f0', lineHeight: 1.5 }}>
                💡 <strong>Mock Test Instructions:</strong> Select the correct answer for each question below. You can submit and review your results instantly. You must achieve at least <strong>{selectedAssignment.pass_mark || 70}%</strong> to unlock the final proctored exam.
              </div>

              {mockQuestions.map((q, idx) => {
                const qId = String(q.id)
                const userAns = mockAnswers[qId]
                const correctOpt = mockResult?.correct_answers?.[qId]
                const isCorrect = mockResult && Number(userAns) === Number(correctOpt)
                const isWrong = mockResult && userAns !== undefined && Number(userAns) !== Number(correctOpt)

                return (
                  <div
                    key={q.id || idx}
                    style={{
                      background: '#ffffff',
                      border: `1px solid ${isCorrect ? '#86efac' : isWrong ? '#fda4af' : '#e2e8f0'}`,
                      borderRadius: 12,
                      padding: 18,
                      boxShadow: '0 1px 3px rgba(0,0,0,0.03)'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14, gap: 10 }}>
                      <h4 style={{ margin: 0, fontSize: 14.5, fontWeight: 700, color: '#0f172a', lineHeight: 1.4 }}>
                        {idx + 1}. {q.question_text}
                      </h4>
                      {mockResult && (
                        <span className={`badge ${isCorrect ? 'badge-green' : 'badge-amber'}`} style={{ fontSize: 11.5, padding: '3px 8px' }}>
                          {isCorrect ? 'Correct ✓' : 'Incorrect ✗'}
                        </span>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                      {['option_a', 'option_b', 'option_c', 'option_d'].map((optKey, optIdx) => {
                        const optText = q[optKey]
                        if (!optText) return null
                        const isSelected = Number(userAns) === optIdx
                        const isThisCorrect = mockResult && Number(correctOpt) === optIdx

                        let optBg = '#f8fafc'
                        let optBorder = '#e2e8f0'
                        if (isSelected) {
                          optBg = '#f3e8ff'
                          optBorder = '#c5307b'
                        }
                        if (mockResult) {
                          if (isThisCorrect) {
                            optBg = '#dcfce7'
                            optBorder = '#22c55e'
                          } else if (isSelected && !isThisCorrect) {
                            optBg = '#ffe4e6'
                            optBorder = '#f43f5e'
                          }
                        }

                        return (
                          <label
                            key={optIdx}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: 12,
                              padding: '12px 16px',
                              borderRadius: 10,
                              background: optBg,
                              border: `1.5px solid ${optBorder}`,
                              cursor: mockResult ? 'default' : 'pointer',
                              fontSize: 13.5,
                              color: '#334155',
                              fontWeight: isSelected || isThisCorrect ? 600 : 400,
                              transition: 'all 0.15s ease'
                            }}
                          >
                            <input
                              type="radio"
                              name={`mock_q_${qId}`}
                              checked={isSelected}
                              disabled={!!mockResult}
                              onChange={() => setMockAnswers({ ...mockAnswers, [qId]: optIdx })}
                              style={{ width: 16, height: 16, accentColor: '#c5307b' }}
                            />
                            <span style={{ flex: 1 }}>{['A', 'B', 'C', 'D'][optIdx]}. {optText}</span>
                            {isThisCorrect && mockResult && (
                              <span style={{ fontSize: 12, fontWeight: 700, color: '#15803d', background: '#bbf7d0', padding: '2px 8px', borderRadius: 4 }}>
                                Correct Answer ✓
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

            <div style={{ marginTop: 16, paddingTop: 14, borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <button className="btn-secondary" onClick={() => setMockModal(false)} style={{ padding: '8px 16px', fontSize: 13 }}>
                Close
              </button>
              {!mockResult ? (
                <button
                  className="btn-primary"
                  onClick={handleMockSubmit}
                  disabled={submittingMock || Object.keys(mockAnswers).length === 0}
                  style={{ padding: '9px 22px', fontSize: 13.5, background: 'linear-gradient(135deg, #7c3aed 0%, #9333ea 100%)' }}
                >
                  {submittingMock ? 'Submitting Mock...' : 'Submit & Grade Mock Test'}
                </button>
              ) : (
                <button className="btn-secondary" onClick={() => setMockModal(false)} style={{ padding: '8px 18px', fontSize: 13 }}>
                  Done Reviewing
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
