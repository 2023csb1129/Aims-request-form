'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useSession } from 'next-auth/react'

const REQUEST_TYPES = [
  'Grade Appeal',
  'Course Drop/Add',
  'Attendance Shortage',
  'Medical Leave Extension',
  'Exam Rescheduling',
  'Fee Waiver',
  'Hostel Leave',
  'Migration Certificate',
  'Transcript Request',
  'Duplicate Documents',
  'Semester Freeze',
  'Re-evaluation of Answer Script',
  'Internship NOC',
  'Other Academic Request',
]

const REASON_CATEGORIES = ['ACADEMIC', 'MEDICAL', 'PERSONAL']

export default function SubmitRequestPage() {
  const { data: session } = useSession()
  const router = useRouter()

  const [step, setStep] = useState(1) // 1: Basic Info, 2: Course Info, 3: Advisor Info, 4: Additional
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  // Form data
  const [draftId, setDraftId] = useState<string | null>(null)
  const [isCourseRelated, setIsCourseRelated] = useState(false)
  const [requestType, setRequestType] = useState('')
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [priority, setPriority] = useState('NORMAL')
  const [affectedSemester, setAffectedSemester] = useState('')
  const [reasonCategory, setReasonCategory] = useState('ACADEMIC')
  const [declared, setDeclared] = useState(false)

  // Course fields
  const [courseSearch, setCourseSearch] = useState('')
  const [courseCode, setCourseCode] = useState('')
  const [courseName, setCourseName] = useState('')
  const [courseId, setCourseId] = useState('')
  const [courses, setCourses] = useState<any[]>([])
  const [showCourseDrop, setShowCourseDrop] = useState(false)

  // Instructor fields
  const [instructors, setInstructors] = useState<any[]>([])
  const [instructorSearch, setInstructorSearch] = useState('')
  const [instructorId, setInstructorId] = useState('')
  const [instructorName, setInstructorName] = useState('')
  const [instructorEmail, setInstructorEmail] = useState('')
  const [showInstructorDrop, setShowInstructorDrop] = useState(false)

  // Advisor fields
  const [advisors, setAdvisors] = useState<any[]>([])
  const [advisorId, setAdvisorId] = useState(session?.user?.studentId ? '' : '')
  const [advisorName, setAdvisorName] = useState('')
  const [advisorEmail, setAdvisorEmail] = useState('')
  const [showAdvisorDrop, setShowAdvisorDrop] = useState(false)

  useEffect(() => {
    fetchAdvisors()
    fetchInstructors()
    fetchCourses()
    
    // Check if editing a draft
    const params = new URLSearchParams(window.location.search)
    const id = params.get('draft')
    if (id) {
      setDraftId(id)
      fetch('/api/requests').then(r => r.json()).then(data => {
        const draft = data.find((d: any) => d.id === id)
        if (draft) {
          setIsCourseRelated(draft.isCourseRelated)
          setRequestType(draft.requestType === 'Draft' ? '' : draft.requestType)
          setSubject(draft.subject === 'Untitled Request' ? '' : draft.subject)
          setDescription(draft.description)
          setPriority(draft.priority)
          setAffectedSemester(draft.affectedSemester || '')
          setReasonCategory(draft.reasonCategory)
          setCourseId(draft.courseId || '')
          setCourseCode(draft.courseCode || '')
          setCourseName(draft.courseName || '')
          if (draft.courseCode) setCourseSearch(`${draft.courseCode} - ${draft.courseName}`)
          setInstructorName(draft.instructorName || '')
          setInstructorEmail(draft.instructorEmail || '')
          if (draft.instructorName) setInstructorSearch(draft.instructorName)
        }
      }).catch(console.error)
    }
  }, [])

  useEffect(() => {
    // Auto-fill advisor from session
    if (session?.user) {
      fetch('/api/student/profile').then(r => r.json()).then(data => {
        if (data.advisor) {
          setAdvisorId(data.advisor.id)
          setAdvisorName(data.advisor.name)
          setAdvisorEmail(data.advisor.email)
        }
      }).catch(() => {})
    }
  }, [session])

  async function fetchAdvisors() {
    try {
      const res = await fetch('/api/users?role=FACULTY_ADVISOR')
      const data = await res.json()
      setAdvisors(data)
    } catch {}
  }

  async function fetchInstructors() {
    try {
      const res = await fetch('/api/users?role=INSTRUCTOR')
      const data = await res.json()
      setInstructors(data)
    } catch {}
  }

  async function fetchCourses() {
    try {
      const res = await fetch('/api/courses')
      const data = await res.json()
      setCourses(data)
    } catch {}
  }

  const filteredCourses = courses.filter(c =>
    courseSearch.length > 1 &&
    (c.courseCode.toLowerCase().includes(courseSearch.toLowerCase()) ||
     c.courseName.toLowerCase().includes(courseSearch.toLowerCase()))
  )

  const filteredInstructors = instructors.filter(i =>
    instructorSearch.length > 1 &&
    (i.name.toLowerCase().includes(instructorSearch.toLowerCase()) ||
     i.email.toLowerCase().includes(instructorSearch.toLowerCase()))
  )

  const filteredAdvisors = advisors.filter(a =>
    a.name.toLowerCase().includes(advisorName.toLowerCase()) ||
    a.email.toLowerCase().includes(advisorName.toLowerCase())
  )

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!declared) {
      setError('Please accept the declaration before submitting.')
      return
    }
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: draftId,
          isDraft: false,
          requestType,
          subject,
          description,
          courseId: courseId || null,
          courseCode: courseCode || null,
          courseName: courseName || null,
          instructorName: instructorName || null,
          instructorEmail: instructorEmail || null,
          advisorName,
          advisorEmail,
          advisorId,
          priority,
          affectedSemester,
          reasonCategory,
          isCourseRelated,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to submit request')
      } else {
        setSuccess('Request submitted successfully!')
        setTimeout(() => router.push(`/dashboard/requests/${data.requestId}`), 1500)
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveDraft() {
    setError('')
    setLoading(true)

    try {
      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: draftId,
          isDraft: true,
          requestType,
          subject,
          description,
          courseId: courseId || null,
          courseCode: courseCode || null,
          courseName: courseName || null,
          instructorName: instructorName || null,
          instructorEmail: instructorEmail || null,
          advisorName,
          advisorEmail,
          advisorId,
          priority,
          affectedSemester,
          reasonCategory,
          isCourseRelated,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Failed to save draft')
      } else {
        setSuccess('Draft saved successfully!')
        setDraftId(data.requestId)
        setTimeout(() => setSuccess(''), 3000)
      }
    } catch {
      setError('Network error. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const user = session?.user
  const steps = ['Basic Info', 'Course Details', 'Advisor & Priority', 'Review & Submit']

  return (
    <div className="fade-in max-w-2xl">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Submit Academic Request</h1>
        <p className="text-gray-400 mt-1">Fill in the form as per the Academic Request Form (IIT Ropar)</p>
      </div>

      {/* Step indicator */}
      <div className="card mb-6">
        <div className="flex items-center gap-0">
          {steps.map((s, i) => (
            <div key={i} className="flex items-center flex-1">
              <div className={`flex items-center gap-2 ${i < steps.length - 1 ? 'flex-1' : ''}`}>
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 cursor-pointer transition-all ${
                    i + 1 < step ? 'bg-green-600 text-white' :
                    i + 1 === step ? 'bg-indigo-600 text-white' :
                    'bg-gray-800 text-gray-500'
                  }`}
                  onClick={() => i + 1 < step && setStep(i + 1)}
                >
                  {i + 1 < step ? '✓' : i + 1}
                </div>
                <span className={`text-xs font-medium hidden sm:block ${i + 1 === step ? 'text-indigo-400' : i + 1 < step ? 'text-green-400' : 'text-gray-500'}`}>
                  {s}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className={`flex-1 h-px mx-2 ${i + 1 < step ? 'bg-green-600' : 'bg-gray-800'}`} />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Auto-filled Info */}
      <div className="card mb-6 bg-indigo-950/20 border-indigo-800/30">
        <p className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-3">Auto-filled Information</p>
        <div className="grid grid-cols-2 gap-3 text-sm">
          <div><span className="text-gray-500">Name:</span> <span className="text-white">{user?.name}</span></div>
          <div><span className="text-gray-500">Email:</span> <span className="text-white text-xs">{user?.email}</span></div>
          <div><span className="text-gray-500">Entry No:</span> <span className="text-white font-mono">{user?.entryNo}</span></div>
          <div><span className="text-gray-500">Department:</span> <span className="text-white">{user?.department}</span></div>
        </div>
      </div>

      <form onSubmit={handleSubmit}>
        {/* STEP 1: Basic Info */}
        {step === 1 && (
          <div className="card fade-in space-y-4">
            <h2 className="font-semibold text-white mb-2">Step 1: Request Details</h2>

            {/* Course related toggle */}
            <div>
              <label className="form-label">Request Type</label>
              <div className="flex gap-3">
                <button type="button"
                  onClick={() => setIsCourseRelated(false)}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-all ${
                    !isCourseRelated ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500'
                  }`}>
                  Non-Course Request
                </button>
                <button type="button"
                  onClick={() => setIsCourseRelated(true)}
                  className={`flex-1 py-2.5 rounded-lg text-sm font-medium border transition-all ${
                    isCourseRelated ? 'bg-indigo-600 border-indigo-500 text-white' : 'bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500'
                  }`}>
                  Course-Related Request
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {isCourseRelated
                  ? '⚡ Workflow: Student → Instructor → Advisor → HOD → Academic Section → Dean'
                  : '⚡ Workflow: Student → Advisor → HOD → Academic Section → Dean'}
              </p>
            </div>

            <div>
              <label className="form-label" htmlFor="request-type-select">Request Category *</label>
              <select id="request-type-select" value={requestType} onChange={e => setRequestType(e.target.value)} className="select-field" required>
                <option value="">Select request type...</option>
                {REQUEST_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>

            <div>
              <label className="form-label" htmlFor="request-subject">Subject / Title *</label>
              <input id="request-subject" type="text" value={subject} onChange={e => setSubject(e.target.value)}
                className="input-field" placeholder="Brief title of your request" required maxLength={200} />
            </div>

            <div>
              <label className="form-label" htmlFor="request-description">Description / Justification *</label>
              <textarea id="request-description" value={description} onChange={e => setDescription(e.target.value)}
                className="input-field resize-none" rows={5} required minLength={20}
                placeholder="Provide detailed description, reason, and any supporting context..." />
              <p className="text-xs text-gray-500 mt-1">{description.length}/2000 characters (minimum 20)</p>
            </div>

            <div className="flex justify-between pt-2">
              <button type="button" onClick={handleSaveDraft} disabled={loading} className="btn-ghost">Save as Draft</button>
              <button type="button"
                disabled={!requestType || !subject || description.length < 20}
                onClick={() => setStep(2)}
                className="btn-primary">
                Next: Course Details →
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Course Info */}
        {step === 2 && (
          <div className="card fade-in space-y-4">
            <h2 className="font-semibold text-white mb-2">Step 2: Course Information</h2>

            {!isCourseRelated ? (
              <div className="alert alert-info">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                </svg>
                This is a non-course request. Course fields are not required.
              </div>
            ) : (
              <>
                {/* Course search */}
                <div className="relative">
                  <label className="form-label">Course Code / Name *</label>
                  <input type="text" value={courseSearch} onChange={e => {
                    const val = e.target.value
                    setCourseSearch(val)
                    setShowCourseDrop(true)
                    // Allow manual entry — sync into courseCode/courseName
                    if (!courseId) {
                      setCourseCode(val)
                      setCourseName(val)
                    }
                  }}
                    onFocus={() => setShowCourseDrop(true)}
                    className="input-field" placeholder="Search course code or name or type manually..."
                    autoComplete="off"
                  />
                  {showCourseDrop && filteredCourses.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 rounded-lg border border-gray-700 overflow-hidden shadow-xl"
                      style={{ background: '#111827' }}>
                      {filteredCourses.slice(0, 8).map(c => (
                        <button key={c.id} type="button"
                          onClick={() => {
                            setCourseCode(c.courseCode)
                            setCourseName(c.courseName)
                            setCourseId(c.id)
                            setCourseSearch(`${c.courseCode} - ${c.courseName}`)
                            setShowCourseDrop(false)
                            // Auto-fill instructor if available
                            if (c.instructor) {
                              setInstructorName(c.instructor.name)
                              setInstructorEmail(c.instructor.email)
                              setInstructorId(c.instructor.id)
                              setInstructorSearch(c.instructor.name)
                            }
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-gray-800 transition-colors flex items-center gap-3">
                          <span className="text-xs font-mono text-indigo-400 bg-indigo-900/30 px-2 py-0.5 rounded">{c.courseCode}</span>
                          <span className="text-sm text-gray-200">{c.courseName}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {courseCode && (
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="form-label">Course Code</label>
                      <input value={courseCode} onChange={e => setCourseCode(e.target.value)} className="input-field" placeholder="e.g. CS201" />
                    </div>
                    <div>
                      <label className="form-label">Course Name</label>
                      <input value={courseName} onChange={e => setCourseName(e.target.value)} className="input-field" placeholder="Course name" />
                    </div>
                  </div>
                )}

                {/* Instructor search */}
                <div className="relative">
                  <label className="form-label">Instructor Name *</label>
                  <input type="text" value={instructorSearch}
                    onChange={e => {
                      const val = e.target.value
                      setInstructorSearch(val)
                      setShowInstructorDrop(true)
                      // Allow manual entry — sync into instructorName
                      if (!instructorId) {
                        setInstructorName(val)
                      }
                    }}
                    onFocus={() => setShowInstructorDrop(true)}
                    className="input-field" placeholder="Search instructor or type manually..." autoComplete="off"
                  />
                  {showInstructorDrop && filteredInstructors.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 rounded-lg border border-gray-700 overflow-hidden shadow-xl"
                      style={{ background: '#111827' }}>
                      {filteredInstructors.slice(0, 6).map(i => (
                        <button key={i.id} type="button"
                          onClick={() => {
                            setInstructorName(i.name)
                            setInstructorEmail(i.email)
                            setInstructorId(i.id)
                            setInstructorSearch(i.name)
                            setShowInstructorDrop(false)
                          }}
                          className="w-full text-left px-4 py-2.5 hover:bg-gray-800 transition-colors">
                          <p className="text-sm text-white">{i.name}</p>
                          <p className="text-xs text-gray-400">{i.email}</p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                {instructorEmail && (
                  <div>
                    <label className="form-label">Instructor Email</label>
                    <input value={instructorEmail} onChange={e => setInstructorEmail(e.target.value)} className="input-field" type="email" />
                  </div>
                )}
              </>
            )}

            <div className="flex gap-3 justify-between pt-2">
              <button type="button" onClick={() => setStep(1)} className="btn-ghost">← Back</button>
              <div className="flex gap-2">
                <button type="button" onClick={handleSaveDraft} disabled={loading} className="btn-ghost">Save Draft</button>
                <button type="button" onClick={() => setStep(3)}
                  disabled={isCourseRelated && (!(courseCode || courseSearch) || !(instructorName || instructorSearch))}
                  className="btn-primary">Next: Advisor Info →</button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Advisor & Priority */}
        {step === 3 && (
          <div className="card fade-in space-y-4">
            <h2 className="font-semibold text-white mb-2">Step 3: Advisor & Priority</h2>

            {/* Advisor search */}
            <div className="relative">
              <label className="form-label">Faculty Advisor *</label>
              <input type="text" value={advisorName}
                onChange={e => { setAdvisorName(e.target.value); setShowAdvisorDrop(true) }}
                onFocus={() => setShowAdvisorDrop(true)}
                className="input-field" placeholder="Search faculty advisor..." autoComplete="off"
              />
              {showAdvisorDrop && filteredAdvisors.length > 0 && advisorName.length > 0 && (
                <div className="absolute z-10 w-full mt-1 rounded-lg border border-gray-700 overflow-hidden shadow-xl"
                  style={{ background: '#111827' }}>
                  {filteredAdvisors.slice(0, 6).map(a => (
                    <button key={a.id} type="button"
                      onClick={() => {
                        setAdvisorName(a.name)
                        setAdvisorEmail(a.email)
                        setAdvisorId(a.id)
                        setShowAdvisorDrop(false)
                      }}
                      className="w-full text-left px-4 py-2.5 hover:bg-gray-800 transition-colors">
                      <p className="text-sm text-white">{a.name}</p>
                      <p className="text-xs text-gray-400">{a.email} · {a.department}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {advisorEmail && (
              <div>
                <label className="form-label">Advisor Email</label>
                <input value={advisorEmail} className="input-field" readOnly />
              </div>
            )}

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="form-label">Priority</label>
                <div className="flex gap-2">
                  {['NORMAL', 'URGENT'].map(p => (
                    <button key={p} type="button"
                      onClick={() => setPriority(p)}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium border transition-all ${
                        priority === p
                          ? p === 'URGENT' ? 'bg-red-900/40 border-red-500 text-red-300' : 'bg-indigo-900/40 border-indigo-500 text-indigo-300'
                          : 'bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-500'
                      }`}>
                      {p === 'URGENT' ? '🔴 ' : '🟢 '}{p}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="form-label">Reason Category</label>
                <select value={reasonCategory} onChange={e => setReasonCategory(e.target.value)} className="select-field">
                  {REASON_CATEGORIES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
            </div>

            <div>
              <label className="form-label">Affected Semester</label>
              <input type="text" value={affectedSemester} onChange={e => setAffectedSemester(e.target.value)}
                className="input-field" placeholder="e.g. Odd Semester 2024-25, Even Semester 2024-25" />
            </div>

            <div className="flex gap-3 justify-between pt-2">
              <button type="button" onClick={() => setStep(2)} className="btn-ghost">← Back</button>
              <div className="flex gap-2">
                <button type="button" onClick={handleSaveDraft} disabled={loading} className="btn-ghost">Save Draft</button>
                <button type="button" onClick={() => setStep(4)}
                  disabled={!advisorName}
                  className="btn-primary">Next: Review →</button>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Review & Submit */}
        {step === 4 && (
          <div className="card fade-in space-y-4">
            <h2 className="font-semibold text-white mb-2">Step 4: Review & Submit</h2>

            {error && (
              <div className="alert alert-error">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                </svg>
                {error}
              </div>
            )}
            {success && (
              <div className="alert alert-success">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
                {success}
              </div>
            )}

            <div className="bg-gray-900/50 rounded-xl p-4 space-y-3 text-sm">
              <ReviewRow label="Request Type" value={requestType} />
              <ReviewRow label="Subject" value={subject} />
              <ReviewRow label="Course Related" value={isCourseRelated ? 'Yes' : 'No'} />
              {isCourseRelated && courseCode && <ReviewRow label="Course" value={`${courseCode} - ${courseName}`} />}
              {isCourseRelated && instructorName && <ReviewRow label="Instructor" value={instructorName} />}
              <ReviewRow label="Faculty Advisor" value={advisorName || '-'} />
              <ReviewRow label="Priority" value={priority} />
              <ReviewRow label="Reason Category" value={reasonCategory} />
              {affectedSemester && <ReviewRow label="Affected Semester" value={affectedSemester} />}
              <div>
                <span className="text-gray-500">Description:</span>
                <p className="text-gray-200 mt-1 bg-gray-800/50 p-2 rounded text-xs leading-relaxed">{description}</p>
              </div>
            </div>

            {/* Workflow preview */}
            <div className="bg-indigo-950/20 border border-indigo-800/30 rounded-xl p-4">
              <p className="text-xs text-indigo-400 font-semibold uppercase mb-2">Approval Workflow</p>
              <div className="flex items-center gap-2 flex-wrap text-xs">
                {(isCourseRelated
                  ? ['Student', 'Instructor', 'Advisor', 'HOD', 'Jr. Asst', 'Superintendent', 'DR Acad', 'Dean']
                  : ['Student', 'Advisor', 'HOD', 'Jr. Asst', 'Superintendent', 'DR Acad', 'Dean']
                ).map((s, i, arr) => (
                  <span key={s} className="flex items-center gap-2">
                    <span className={`px-2 py-1 rounded-full ${i === 0 ? 'bg-green-900/40 text-green-400 border border-green-700/40' : 'bg-gray-800 text-gray-400'}`}>
                      {s}
                    </span>
                    {i < arr.length - 1 && <span className="text-gray-600">→</span>}
                  </span>
                ))}
              </div>
            </div>

            {/* Declaration */}
            <div className="border border-gray-700 rounded-xl p-4">
              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  id="declaration-checkbox"
                  checked={declared}
                  onChange={e => setDeclared(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-indigo-500"
                />
                <span className="text-sm text-gray-300 leading-relaxed">
                  I hereby declare that the information provided in this form is true and correct to the best of my knowledge.
                  I understand that providing false information may result in disciplinary action. I agree to abide by the
                  decision of the competent authority.
                </span>
              </label>
            </div>

            <div className="flex gap-3 justify-between pt-2">
              <button type="button" onClick={() => setStep(3)} className="btn-ghost">← Back</button>
              <div className="flex gap-2">
                <button type="button" onClick={handleSaveDraft} disabled={loading} className="btn-ghost hidden sm:block">Save Draft</button>
                <button type="submit" className="btn-primary" id="submit-request-btn"
                  disabled={loading || !declared}>
                  {loading ? (
                    <>
                      <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M21 12a9 9 0 11-6.219-8.56"/>
                      </svg>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/>
                      </svg>
                      Submit Request
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </form>
    </div>
  )
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <span className="text-gray-500 w-36 flex-shrink-0">{label}:</span>
      <span className="text-gray-200">{value}</span>
    </div>
  )
}
