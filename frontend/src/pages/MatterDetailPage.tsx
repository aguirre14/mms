import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { matterService, documentService, taskService, timeEntryService, userService } from '../services/api'
import { ActivityItem, BillingSummary, Comment, Document, Matter, Task, TaskPriority, TimeEntry, User } from '../types'
import { useAuthStore } from '../store/authStore'
import { Download, DollarSign, MessageSquare, Pencil, Plus, Timer, Trash2, Upload } from 'lucide-react'

const canEditMatter = (role?: string) =>
  role === 'admin' || role === 'attorney' || role === 'paralegal'

const canDeleteTimeEntry = (role: string | undefined, currentUserId: string | undefined, entry: TimeEntry) => {
  if (role === 'admin' || role === 'attorney') {
    return true
  }

  if (role === 'paralegal') {
    return currentUserId === entry.user_id
  }

  return false
}

const priorityStyles: Record<TaskPriority, string> = {
  low: 'bg-slate-100 text-slate-700',
  medium: 'bg-blue-100 text-blue-700',
  high: 'bg-amber-100 text-amber-800',
  urgent: 'bg-red-100 text-red-700',
}

export default function MatterDetailPage() {
  const { id } = useParams<{ id: string }>()
  const user = useAuthStore((s) => s.user)
  const [matter, setMatter] = useState<Matter | null>(null)
  const [documents, setDocuments] = useState<Document[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([])
  const [billingSummary, setBillingSummary] = useState<BillingSummary>({
    entry_count: 0,
    total_hours: 0,
    total_value: 0,
  })
  const [comments, setComments] = useState<Comment[]>([])
  const [activity, setActivity] = useState<ActivityItem[]>([])
  const [assignableUsers, setAssignableUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [uploadingDocument, setUploadingDocument] = useState(false)
  const [creatingTask, setCreatingTask] = useState(false)
  const [creatingTimeEntry, setCreatingTimeEntry] = useState(false)
  const [submittingComment, setSubmittingComment] = useState(false)
  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null)
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null)
  const [deletingTimeEntryId, setDeletingTimeEntryId] = useState<string | null>(null)
  const [documentError, setDocumentError] = useState('')
  const [taskError, setTaskError] = useState('')
  const [timeEntryError, setTimeEntryError] = useState('')
  const [commentError, setCommentError] = useState('')
  const [showTaskForm, setShowTaskForm] = useState(false)
  const [showTimeEntryForm, setShowTimeEntryForm] = useState(false)
  const [activeTab, setActiveTab] = useState<'overview' | 'documents' | 'tasks' | 'billing'>('overview')
  const [commentContent, setCommentContent] = useState('')
  const [taskForm, setTaskForm] = useState({
    title: '',
    description: '',
    assigned_to: '',
    due_date: '',
    priority: 'medium' as TaskPriority,
  })
  const [timeEntryForm, setTimeEntryForm] = useState({
    hours: '',
    description: '',
    date: new Date().toISOString().slice(0, 10),
    rate_per_hour: '',
  })
  const [editingTaskForm, setEditingTaskForm] = useState({
    title: '',
    description: '',
    assigned_to: '',
    due_date: '',
    status: 'pending' as Task['status'],
    priority: 'medium' as TaskPriority,
  })

  useEffect(() => {
    fetchData()
    if (canEditMatter(user?.role)) {
      fetchAssignableUsers()
    }
  }, [id])

  const fetchData = async () => {
    if (!id) return
    try {
      setLoading(true)
      const [matterRes, docsRes, tasksRes, timeEntryRes, billingSummaryRes, commentsRes, activityRes] = await Promise.all([
        matterService.getById(id),
        documentService.getByMatter(id),
        taskService.getByMatter(id),
        timeEntryService.getByMatter(id),
        timeEntryService.getMatterSummary(id),
        matterService.getComments(id),
        matterService.getActivity(id),
      ])

      setMatter(matterRes.data)
      setDocuments(docsRes.data)
      setTasks(tasksRes.data)
      setTimeEntries(timeEntryRes.data)
      setBillingSummary(billingSummaryRes.data)
      setComments(commentsRes.data)
      setActivity(activityRes.data)
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleCreateTimeEntry = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return

    setTimeEntryError('')
    setCreatingTimeEntry(true)

    try {
      const response = await timeEntryService.create(
        id,
        Number(timeEntryForm.hours),
        timeEntryForm.description,
        timeEntryForm.date,
        timeEntryForm.rate_per_hour ? Number(timeEntryForm.rate_per_hour) : undefined
      )
      setTimeEntries((current) => [response.data, ...current])
      setBillingSummary((current) => ({
        entry_count: current.entry_count + 1,
        total_hours: current.total_hours + Number(response.data.hours),
        total_value:
          current.total_value +
          Number(response.data.hours) * Number(response.data.rate_per_hour || 0),
      }))
      setTimeEntryForm({
        hours: '',
        description: '',
        date: new Date().toISOString().slice(0, 10),
        rate_per_hour: '',
      })
      setShowTimeEntryForm(false)
    } catch (error: any) {
      console.error('Error creating time entry:', error)
      setTimeEntryError(error.response?.data?.error || 'Could not create time entry')
    } finally {
      setCreatingTimeEntry(false)
    }
  }

  const handleDeleteTimeEntry = async (timeEntryId: string) => {
    if (!window.confirm('Delete this time entry?')) return

    setDeletingTimeEntryId(timeEntryId)
    try {
      const entryToDelete = timeEntries.find((entry) => entry.id === timeEntryId)
      await timeEntryService.delete(timeEntryId)
      setTimeEntries((current) => current.filter((entry) => entry.id !== timeEntryId))
      if (entryToDelete) {
        setBillingSummary((current) => ({
          entry_count: Math.max(0, current.entry_count - 1),
          total_hours: Math.max(0, current.total_hours - Number(entryToDelete.hours)),
          total_value: Math.max(
            0,
            current.total_value -
              Number(entryToDelete.hours) * Number(entryToDelete.rate_per_hour || 0)
          ),
        }))
      }
    } catch (error: any) {
      console.error('Error deleting time entry:', error)
      setTimeEntryError(error.response?.data?.error || 'Could not delete time entry')
    } finally {
      setDeletingTimeEntryId(null)
    }
  }

  const refreshTimeline = async () => {
    if (!id) return
    try {
      const [commentsRes, activityRes] = await Promise.all([
        matterService.getComments(id),
        matterService.getActivity(id),
      ])
      setComments(commentsRes.data)
      setActivity(activityRes.data)
    } catch (error) {
      console.error('Error refreshing timeline:', error)
    }
  }

  const fetchAssignableUsers = async () => {
    try {
      const response = await userService.getAssignableUsers()
      setAssignableUsers(response.data)
    } catch (error) {
      console.error('Error fetching assignable users:', error)
    }
  }

  const handleDeleteDocument = async (documentId: string) => {
    if (window.confirm('Delete this document?')) {
      try {
        await documentService.delete(documentId)
        setDocuments((current) => current.filter((d) => d.id !== documentId))
        refreshTimeline()
      } catch (error) {
        console.error('Error deleting document:', error)
      }
    }
  }

  const handleUploadDocument = async (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!id) return

    const file = event.target.files?.[0]
    if (!file) return

    setDocumentError('')
    setUploadingDocument(true)

    try {
      const response = await documentService.upload(id, file)
      setDocuments((current) => [response.data, ...current])
      event.target.value = ''
      refreshTimeline()
    } catch (error: any) {
      console.error('Error uploading document:', error)
      setDocumentError(error.response?.data?.error || 'Could not upload document')
    } finally {
      setUploadingDocument(false)
    }
  }

  const handleDownloadDocument = async (document: Document) => {
    try {
      const response = await documentService.download(document.id)
      const blobUrl = window.URL.createObjectURL(new Blob([response.data]))
      const link = window.document.createElement('a')
      link.href = blobUrl
      link.download = document.filename
      window.document.body.appendChild(link)
      link.click()
      link.remove()
      window.URL.revokeObjectURL(blobUrl)
    } catch (error) {
      console.error('Error downloading document:', error)
    }
  }

  const handleDeleteTask = async (taskId: string) => {
    if (window.confirm('Delete this task?')) {
      try {
        await taskService.delete(taskId)
        setTasks((current) => current.filter((t) => t.id !== taskId))
      } catch (error) {
        console.error('Error deleting task:', error)
      }
    }
  }

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return

    setTaskError('')
    setCreatingTask(true)

    try {
      const response = await taskService.create(
        id,
        taskForm.title,
        taskForm.description,
        taskForm.assigned_to,
        taskForm.due_date || undefined,
        taskForm.priority
      )
      setTasks((current) => [response.data, ...current])
      setTaskForm({
        title: '',
        description: '',
        assigned_to: '',
        due_date: '',
        priority: 'medium',
      })
      setShowTaskForm(false)
      refreshTimeline()
    } catch (error: any) {
      console.error('Error creating task:', error)
      setTaskError(error.response?.data?.error || 'Could not create task')
    } finally {
      setCreatingTask(false)
    }
  }

  const handleTaskUpdate = async (taskId: string, updates: Partial<Task>) => {
    setUpdatingTaskId(taskId)
    try {
      const response = await taskService.update(
        taskId,
        updates.title,
        updates.description,
        updates.status,
        updates.assigned_to,
        updates.due_date,
        updates.priority
      )
      setTasks((current) => current.map((task) => (task.id === taskId ? response.data : task)))
    } catch (error) {
      console.error('Error updating task:', error)
    } finally {
      setUpdatingTaskId(null)
    }
  }

  const startEditingTask = (task: Task) => {
    setEditingTaskId(task.id)
    setEditingTaskForm({
      title: task.title,
      description: task.description || '',
      assigned_to: task.assigned_to,
      due_date: task.due_date ? task.due_date.slice(0, 10) : '',
      status: task.status,
      priority: task.priority,
    })
  }

  const handleSaveTaskEdit = async (taskId: string) => {
    setUpdatingTaskId(taskId)
    try {
      const response = await taskService.update(
        taskId,
        editingTaskForm.title,
        editingTaskForm.description,
        editingTaskForm.status,
        editingTaskForm.assigned_to,
        editingTaskForm.due_date || undefined,
        editingTaskForm.priority
      )
      setTasks((current) => current.map((task) => (task.id === taskId ? response.data : task)))
      setEditingTaskId(null)
    } catch (error) {
      console.error('Error saving task:', error)
    } finally {
      setUpdatingTaskId(null)
    }
  }

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!id) return

    setCommentError('')
    setSubmittingComment(true)

    try {
      const response = await matterService.addComment(id, commentContent)
      setComments((current) => [response.data, ...current])
      setCommentContent('')
      refreshTimeline()
    } catch (error: any) {
      console.error('Error adding comment:', error)
      setCommentError(error.response?.data?.error || 'Could not add comment')
    } finally {
      setSubmittingComment(false)
    }
  }

  if (loading) return <p className="text-gray-600">Loading...</p>
  if (!matter) return <p className="text-gray-600">Matter not found</p>

  return (
    <div className="space-y-6">
      <div className="rounded-lg bg-white p-6 shadow">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h1 className="mb-2 text-3xl font-bold">{matter.title}</h1>
            <p className="mb-4 text-gray-600">{matter.description || 'No matter description yet.'}</p>
            <span
              className={`rounded-full px-3 py-1 text-sm font-medium ${
                matter.status === 'active'
                  ? 'bg-green-100 text-green-800'
                  : matter.status === 'on_hold'
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-gray-100 text-gray-800'
              }`}
            >
              {matter.status}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-4 rounded-lg bg-gray-50 p-4 text-sm lg:min-w-[260px]">
            <div>
              <p className="text-gray-500">Created</p>
              <p className="font-medium text-gray-900">
                {new Date(matter.created_at).toLocaleDateString()}
              </p>
            </div>
            <div>
              <p className="text-gray-500">Updated</p>
              <p className="font-medium text-gray-900">
                {new Date(matter.updated_at).toLocaleDateString()}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="mb-6 border-b border-gray-200">
        <div className="flex flex-wrap gap-8">
          <button
            onClick={() => setActiveTab('overview')}
            className={`border-b-2 px-4 py-3 font-medium transition ${
              activeTab === 'overview'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={`border-b-2 px-4 py-3 font-medium transition ${
              activeTab === 'documents'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            Documents ({documents.length})
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={`border-b-2 px-4 py-3 font-medium transition ${
              activeTab === 'tasks'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            Tasks ({tasks.length})
          </button>
          <button
            onClick={() => setActiveTab('billing')}
            className={`border-b-2 px-4 py-3 font-medium transition ${
              activeTab === 'billing'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900'
            }`}
          >
            Billing ({timeEntries.length})
          </button>
        </div>
      </div>

      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.15fr,0.85fr]">
          <div className="space-y-6">
            <div className="rounded-lg bg-white p-6 shadow">
              <h2 className="mb-4 text-xl font-semibold">Matter Summary</h2>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-gray-200 p-4">
                  <p className="text-sm text-gray-500">Documents</p>
                  <p className="mt-2 text-2xl font-bold text-gray-900">{documents.length}</p>
                </div>
                <div className="rounded-lg border border-gray-200 p-4">
                  <p className="text-sm text-gray-500">Tasks</p>
                  <p className="mt-2 text-2xl font-bold text-gray-900">{tasks.length}</p>
                </div>
                <div className="rounded-lg border border-gray-200 p-4">
                  <p className="text-sm text-gray-500">Comments</p>
                  <p className="mt-2 text-2xl font-bold text-gray-900">{comments.length}</p>
                </div>
              </div>
            </div>

            <div className="rounded-lg bg-white p-6 shadow">
              <div className="mb-4 flex items-center gap-2">
                <MessageSquare className="h-5 w-5 text-blue-600" />
                <h2 className="text-xl font-semibold">Comments</h2>
              </div>
              {canEditMatter(user?.role) && (
                <form onSubmit={handleAddComment} className="mb-6 space-y-3">
                  {commentError && (
                    <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                      {commentError}
                    </div>
                  )}
                  <textarea
                    value={commentContent}
                    onChange={(e) => setCommentContent(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-4 py-3 focus:ring-2 focus:ring-blue-500"
                    rows={4}
                    placeholder="Add a note, update, or next step for the team..."
                    required
                  />
                  <button
                    type="submit"
                    disabled={submittingComment}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {submittingComment ? 'Posting...' : 'Add Comment'}
                  </button>
                </form>
              )}
              {comments.length === 0 ? (
                <p className="text-gray-600">No comments yet.</p>
              ) : (
                <div className="space-y-4">
                  {comments.map((comment) => (
                    <div key={comment.id} className="rounded-lg border border-gray-200 p-4">
                      <div className="mb-2 flex items-center justify-between gap-4">
                        <div>
                          <p className="font-medium text-gray-900">
                            {comment.first_name} {comment.last_name}
                          </p>
                          <p className="text-xs text-gray-500">{comment.role}</p>
                        </div>
                        <p className="text-xs text-gray-500">
                          {new Date(comment.created_at).toLocaleString()}
                        </p>
                      </div>
                      <p className="text-sm leading-6 text-gray-700">{comment.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="rounded-lg bg-white p-6 shadow">
            <h2 className="mb-4 text-xl font-semibold">Matter Timeline</h2>
            {activity.length === 0 ? (
              <p className="text-gray-600">No activity recorded yet.</p>
            ) : (
              <div className="space-y-4">
                {activity.map((item) => (
                  <div key={item.id} className="border-l-2 border-blue-100 pl-4">
                    <p className="font-medium text-gray-900">{item.title}</p>
                    {item.description && (
                      <p className="mt-1 text-sm text-gray-600">{item.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap gap-3 text-xs text-gray-500">
                      {item.actor_name && <span>{item.actor_name}</span>}
                      <span>{new Date(item.created_at).toLocaleString()}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'documents' && (
        <div className="rounded-lg bg-white p-6 shadow">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold">Documents</h2>
            {canEditMatter(user?.role) && (
              <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
                <Upload className="h-4 w-4" />
                {uploadingDocument ? 'Uploading...' : 'Upload Document'}
                <input
                  type="file"
                  className="hidden"
                  onChange={handleUploadDocument}
                  disabled={uploadingDocument}
                />
              </label>
            )}
          </div>
          {documentError && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {documentError}
            </div>
          )}
          {documents.length === 0 ? (
            <p className="text-gray-600">No documents uploaded</p>
          ) : (
            <div className="space-y-2">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex items-center justify-between rounded-lg border border-gray-200 p-3 hover:bg-gray-50"
                >
                  <div>
                    <p className="font-medium">{doc.filename}</p>
                    <p className="text-sm text-gray-600">
                      {(doc.file_size / 1024).toFixed(2)} KB
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => handleDownloadDocument(doc)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      <Download className="h-4 w-4" />
                    </button>
                    {canEditMatter(user?.role) && (
                      <button
                        onClick={() => handleDeleteDocument(doc.id)}
                        className="text-red-600 hover:text-red-800"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'tasks' && (
        <div className="rounded-lg bg-white p-6 shadow">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-xl font-semibold">Tasks</h2>
            {canEditMatter(user?.role) && (
              <button
                onClick={() => setShowTaskForm(!showTaskForm)}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
              >
                <Plus className="h-4 w-4" />
                New Task
              </button>
            )}
          </div>
          {showTaskForm && (
            <form
              onSubmit={handleCreateTask}
              className="mb-6 space-y-4 rounded-lg border border-gray-200 p-4"
            >
              {taskError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {taskError}
                </div>
              )}
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Task Title</label>
                <input
                  type="text"
                  value={taskForm.title}
                  onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Description</label>
                <textarea
                  value={taskForm.description}
                  onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })}
                  className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                  rows={3}
                />
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Assign To</label>
                  <select
                    value={taskForm.assigned_to}
                    onChange={(e) => setTaskForm({ ...taskForm, assigned_to: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                    required
                  >
                    <option value="">Select team member</option>
                    {assignableUsers.map((assignee) => (
                      <option key={assignee.id} value={assignee.id}>
                        {assignee.first_name} {assignee.last_name} ({assignee.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Priority</label>
                  <select
                    value={taskForm.priority}
                    onChange={(e) =>
                      setTaskForm({ ...taskForm, priority: e.target.value as TaskPriority })
                    }
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Due Date</label>
                  <input
                    type="date"
                    value={taskForm.due_date}
                    onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })}
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={creatingTask}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                  {creatingTask ? 'Creating...' : 'Create Task'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowTaskForm(false)}
                  className="rounded-lg bg-gray-200 px-4 py-2 text-gray-800 hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
          {tasks.length === 0 ? (
            <p className="text-gray-600">No tasks created</p>
          ) : (
            <div className="space-y-3">
              {tasks.map((task) => {
                const isEditing = editingTaskId === task.id

                return (
                  <div
                    key={task.id}
                    className="rounded-lg border border-gray-200 p-4 hover:bg-gray-50"
                  >
                    {isEditing ? (
                      <div className="space-y-4">
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                          <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">Title</label>
                            <input
                              type="text"
                              value={editingTaskForm.title}
                              onChange={(e) =>
                                setEditingTaskForm((current) => ({ ...current, title: e.target.value }))
                              }
                              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                          <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">Assign To</label>
                            <select
                              value={editingTaskForm.assigned_to}
                              onChange={(e) =>
                                setEditingTaskForm((current) => ({
                                  ...current,
                                  assigned_to: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                            >
                              {assignableUsers.map((assignee) => (
                                <option key={assignee.id} value={assignee.id}>
                                  {assignee.first_name} {assignee.last_name} ({assignee.role})
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="mb-1 block text-sm font-medium text-gray-700">Description</label>
                          <textarea
                            value={editingTaskForm.description}
                            onChange={(e) =>
                              setEditingTaskForm((current) => ({
                                ...current,
                                description: e.target.value,
                              }))
                            }
                            className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                            rows={3}
                          />
                        </div>
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                          <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">Status</label>
                            <select
                              value={editingTaskForm.status}
                              onChange={(e) =>
                                setEditingTaskForm((current) => ({
                                  ...current,
                                  status: e.target.value as Task['status'],
                                }))
                              }
                              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="pending">Pending</option>
                              <option value="in_progress">In Progress</option>
                              <option value="completed">Completed</option>
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">Priority</label>
                            <select
                              value={editingTaskForm.priority}
                              onChange={(e) =>
                                setEditingTaskForm((current) => ({
                                  ...current,
                                  priority: e.target.value as TaskPriority,
                                }))
                              }
                              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                            >
                              <option value="low">Low</option>
                              <option value="medium">Medium</option>
                              <option value="high">High</option>
                              <option value="urgent">Urgent</option>
                            </select>
                          </div>
                          <div>
                            <label className="mb-1 block text-sm font-medium text-gray-700">Due Date</label>
                            <input
                              type="date"
                              value={editingTaskForm.due_date}
                              onChange={(e) =>
                                setEditingTaskForm((current) => ({
                                  ...current,
                                  due_date: e.target.value,
                                }))
                              }
                              className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveTaskEdit(task.id)}
                            disabled={updatingTaskId === task.id}
                            className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                          >
                            Save Changes
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingTaskId(null)}
                            className="rounded-lg bg-gray-200 px-4 py-2 text-gray-800 hover:bg-gray-300"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="font-medium text-gray-900">{task.title}</p>
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${priorityStyles[task.priority]}`}
                            >
                              {task.priority}
                            </span>
                          </div>
                          <p className="mt-1 text-sm text-gray-600">
                            {task.description || 'No task description'}
                          </p>
                          <div className="mt-3 flex flex-wrap gap-4 text-sm text-gray-500">
                            <span>
                              Assigned to:{' '}
                              {task.assigned_to_first_name && task.assigned_to_last_name
                                ? `${task.assigned_to_first_name} ${task.assigned_to_last_name}`
                                : task.assigned_to}
                            </span>
                            <span>
                              Due:{' '}
                              {task.due_date
                                ? new Date(task.due_date).toLocaleDateString()
                                : 'No due date'}
                            </span>
                          </div>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                          <select
                            value={task.status}
                            disabled={!canEditMatter(user?.role) || updatingTaskId === task.id}
                            onChange={(e) =>
                              handleTaskUpdate(task.id, {
                                status: e.target.value as Task['status'],
                              })
                            }
                            className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="pending">Pending</option>
                            <option value="in_progress">In Progress</option>
                            <option value="completed">Completed</option>
                          </select>
                          {canEditMatter(user?.role) && (
                            <>
                              <button
                                type="button"
                                onClick={() => startEditingTask(task)}
                                className="text-blue-600 hover:text-blue-800"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteTask(task.id)}
                                className="text-red-600 hover:text-red-800"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      )}

      {activeTab === 'billing' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-lg bg-white p-6 shadow">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-blue-100 p-3 text-blue-600">
                  <Timer className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Logged Hours</p>
                  <p className="text-2xl font-bold text-gray-900">
                    {billingSummary.total_hours.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
            <div className="rounded-lg bg-white p-6 shadow">
              <div className="flex items-center gap-3">
                <div className="rounded-full bg-emerald-100 p-3 text-emerald-600">
                  <DollarSign className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-sm text-gray-500">Estimated Value</p>
                  <p className="text-2xl font-bold text-gray-900">
                    ${billingSummary.total_value.toFixed(2)}
                  </p>
                </div>
              </div>
            </div>
            <div className="rounded-lg bg-white p-6 shadow">
              <p className="text-sm text-gray-500">Entries</p>
              <p className="mt-2 text-2xl font-bold text-gray-900">
                {billingSummary.entry_count}
              </p>
            </div>
          </div>

          <div className="rounded-lg bg-white p-6 shadow">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold">Time Entries</h2>
                <p className="text-sm text-gray-500">
                  Capture billable work directly from the matter.
                </p>
              </div>
              {canEditMatter(user?.role) && (
                <button
                  onClick={() => setShowTimeEntryForm((current) => !current)}
                  className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4" />
                  Log Time
                </button>
              )}
            </div>

            {showTimeEntryForm && (
              <form
                onSubmit={handleCreateTimeEntry}
                className="mb-6 space-y-4 rounded-lg border border-gray-200 p-4"
              >
                {timeEntryError && (
                  <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                    {timeEntryError}
                  </div>
                )}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">Hours</label>
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      value={timeEntryForm.hours}
                      onChange={(e) => setTimeEntryForm((current) => ({ ...current, hours: e.target.value }))}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">Date</label>
                    <input
                      type="date"
                      value={timeEntryForm.date}
                      onChange={(e) => setTimeEntryForm((current) => ({ ...current, date: e.target.value }))}
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                      required
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Rate Per Hour
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={timeEntryForm.rate_per_hour}
                      onChange={(e) =>
                        setTimeEntryForm((current) => ({
                          ...current,
                          rate_per_hour: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                      placeholder="Optional"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Description</label>
                  <textarea
                    value={timeEntryForm.description}
                    onChange={(e) =>
                      setTimeEntryForm((current) => ({ ...current, description: e.target.value }))
                    }
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 focus:ring-2 focus:ring-blue-500"
                    rows={3}
                    placeholder="Describe the work completed..."
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <button
                    type="submit"
                    disabled={creatingTimeEntry}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    {creatingTimeEntry ? 'Saving...' : 'Save Time Entry'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowTimeEntryForm(false)}
                    className="rounded-lg bg-gray-200 px-4 py-2 text-gray-800 hover:bg-gray-300"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            )}

            {!showTimeEntryForm && timeEntryError && (
              <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {timeEntryError}
              </div>
            )}

            {timeEntries.length === 0 ? (
              <p className="text-gray-600">No time entries logged for this matter yet.</p>
            ) : (
              <div className="space-y-3">
                {timeEntries.map((entry) => {
                  const entryValue = Number(entry.hours) * Number(entry.rate_per_hour || 0)
                  const canDeleteEntry = canDeleteTimeEntry(user?.role, user?.id, entry)

                  return (
                    <div
                      key={entry.id}
                      className="flex flex-col gap-4 rounded-lg border border-gray-200 p-4 lg:flex-row lg:items-start lg:justify-between"
                    >
                      <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-3">
                          <p className="font-medium text-gray-900">{entry.description}</p>
                          <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-700">
                            {Number(entry.hours).toFixed(2)} hrs
                          </span>
                          {entry.rate_per_hour !== null && entry.rate_per_hour !== undefined && (
                            <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-medium text-emerald-700">
                              ${Number(entry.rate_per_hour).toFixed(2)}/hr
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                          <span>
                            {entry.first_name} {entry.last_name}
                          </span>
                          <span>{new Date(entry.date).toLocaleDateString()}</span>
                          <span>Created {new Date(entry.created_at).toLocaleString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <p className="text-sm font-medium text-gray-700">
                          {entryValue > 0 ? `$${entryValue.toFixed(2)}` : 'No rate set'}
                        </p>
                        {canDeleteEntry && (
                          <button
                            type="button"
                            disabled={deletingTimeEntryId === entry.id}
                            onClick={() => handleDeleteTimeEntry(entry.id)}
                            className="text-red-600 hover:text-red-800 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
