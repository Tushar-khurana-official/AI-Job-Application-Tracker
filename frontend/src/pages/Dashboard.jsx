import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import client from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';
import { ToastProvider } from '../components/Toast.jsx';

export default function Dashboard() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();
  const [showForm, setShowForm] = useState(false);
  const [newApplication, setNewApplication] = useState({
    postingId: null,
    newPosting: false,
    company: '',
    role: '',
    location: '',
    type: '',
    description: '',
    applicationDate: new Date().toISOString().split('T')[0],
  });
  const [postings, setPostings] = useState([]);
  const [selectedPosting, setSelectedPosting] = useState(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    loadApplications();
    loadPostings();
  }, []);

  async function loadApplications() {
    setLoading(true);
    try {
      const { data } = await client.get('/applications');
      setApplications(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load applications');
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to load applications' });
    } finally {
      setLoading(false);
    }
  }

  async function loadPostings() {
    try {
      const { data } = await client.get('/postings');
      setPostings(data);
    } catch (err) {
      setPostings([]);
    }
  }

  function handleCloseForm() {
    setShowForm(false);
    setNewApplication({
      postingId: null,
      newPosting: false,
      company: '',
      role: '',
      location: '',
      type: '',
      description: '',
      applicationDate: new Date().toISOString().split('T')[0],
    });
    setSelectedPosting(null);
  }

  async function handleSubmit() {
    if (!selectedPosting) {
      setError('Please select a job posting first');
      addToast({ type: 'error', message: 'Please select a job posting first' });
      return;
    }
    setFormSubmitting(true);
    try {
      const { data } = await client.post('/applications', {
        jobPostingId: selectedPosting.id,
        applicationDate: newApplication.applicationDate,
      });
      navigate(`/applications/${data.id}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create application');
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to create application' });
    } finally {
      setFormSubmitting(false);
    }
  }

  const [deleteConf, setDeleteConf] = useState(null);

  async function handleDelete(id) {
    setDeleteConf(id);
  }

  async function handleDeleteConfirmed(id) {
    setLoading(true);
    try {
      await client.delete(`/applications/${id}`);
      setApplications(applications.filter((app) => app.id !== id));
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete application');
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to delete application' });
    } finally {
      setLoading(false);
    }
    setDeleteConf(null);
  }

  async function handleImportSubmit() {
    setImportResult(null);
    const postingsJson = importPostingsValue.trim();
    const draftsJson = importDraftsValue.trim();

    if (postingsJson) {
      try {
        const { data } = await client.post('/import/postings', {
          postings: JSON.parse(postingsJson),
        });
        setImportResult({
          type: 'postings',
          inserted: data.inserted,
          skippedAsDuplicate: data.skippedAsDuplicate,
          failed: data.failed,
        });
      } catch (err) {
        setImportResult({
          type: 'postings',
          error: err.response?.data?.error || 'Failed to import postings',
        });
        addToast({ type: 'error', message: err.response?.data?.error || 'Failed to import postings' });
      }
    }

    if (draftsJson) {
      try {
        const { data } = await client.post('/import/drafts', {
          drafts: JSON.parse(draftsJson),
        });
        setImportResult({
          type: 'drafts',
          inserted: data.inserted,
          skippedAsDuplicate: data.skippedAsDuplicate,
          failed: data.failed,
        });
      } catch (err) {
        setImportResult({
          type: 'drafts',
          error: err.response?.data?.error || 'Failed to import drafts',
        });
        addToast({ type: 'error', message: err.response?.data?.error || 'Failed to import drafts' });
      }
    }
  }

  function handleCloseImport() {
    setShowImport(false);
    setImportResult(null);
    setImportPostingsValue('');
    setImportDraftsValue('');
  }

  return (
    <ToastProvider>
      <div className="min-h-screen max-w-4xl mx-auto px-4 py-10 bg-slate-50">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-semibold">Your Applications</h1>
        <div className="flex gap-3">
          <button onClick={() => setShowForm(true)} className="text-sm text-slate-400 hover:text-slate-500">
            + New Application
          </button>
          <button onClick={() => setShowImport(true)} className="text-sm text-slate-400 hover:text-slate-500">
            Bulk Import
          </button>
          <Link to="/postings" className="text-sm text-slate-400 hover:text-slate-500">
            Job Postings
          </Link>
        </div>
        <button onClick={() => { localStorage.removeItem('token'); navigate('/login'); }} className="text-sm text-slate-400 hover:text-slate-500">
          Log out
        </button>
      </div>

      <div className="mb-6">
        {loading && <p className="text-slate-400">Loading applications...</p>}
        {error && <p className="text-red-600">{error}</p>}
      </div>

      <div className="space-y-3">
        {applications.map((app) => (
          <Link key={app.id} to={`/applications/${app.id}`}>
            <div className="block bg-white border border-slate-200 rounded-xl p-5 hover:border-indigo-300 transition shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-slate-900">
                    {app.jobPosting.role || 'Untitled role'}
                    {app.jobPosting.company ? ` @ ${app.jobPosting.company}` : ''}
                  </p>
                  <p className="text-sm text-slate-400">
                    {app.jobPosting.location || 'Location unknown'} ·
                    {new Date(app.applicationDate).toLocaleDateString()}
                  </p>
                </div>
                <StatusBadge status={app.status} />
                <button
                  onClick={(e) => { e.preventDefault(); e.stopPropagation(); handleDelete(app.id); }}
                  className="text-sm text-red-600 hover:text-red-700"
                >
                  Delete
                </button>
              </div>
              <ConfirmDialog
                show={deleteConf && deleteConf === app.id}
                setShow={() => setDeleteConf(null)}
                title="Confirm Deletion"
                message="Are you sure you want to delete this application? This action cannot be undone."
                onConfirm={handleDeleteConfirmed}
                onCancel={() => setDeleteConf(null)}
                confirmType="destructive"
              />
            </div>
          </Link>
        ))}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-indigo-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 w-full max-w-md shadow-sm">
            <h2 className="text-xl font-semibold mb-6">
              {newApplication.newPosting ? 'Add New Job Posting' : 'Select Job Posting'}
            </h2>

            {!newApplication.newPosting && selectedPosting ? (
              <div>
                <label className="block text-sm mb-1 text-slate-500">Application Date</label>
                <input
                  type="date"
                  value={newApplication.applicationDate}
                  onChange={(e) =>
                    setNewApplication({ ...newApplication, applicationDate: e.target.value })}
                  className="w-full mb-6 px-3 py-2 rounded-lg bg-white border border-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-900"
                />
              </div>
            ) : null}

            {!newApplication.newPosting && !selectedPosting ? (
              <p className="text-sm text-slate-400 mb-4">Select a job posting above to auto-fill details, or add a new posting manually.</p>
            ) : null}

            {newApplication.newPosting && (
              <div className="space-y-4 mb-4">
                <label className="block text-sm mb-1 text-slate-500">Company</label>
                <input
                  value={newApplication.company}
                  onChange={(e) =>
                    setNewApplication({ ...newApplication, company: e.target.value })}
                  className="w-full mb-4 px-3 py-2 rounded-lg bg-white border border-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-900"
                  required
                />
                <label className="block text-sm mb-1 text-slate-500">Role</label>
                <input
                  value={newApplication.role}
                  onChange={(e) =>
                    setNewApplication({ ...newApplication, role: e.target.value })}
                  className="w-full mb-4 px-3 py-2 rounded-lg bg-white border border-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 text-slate-900"
                  required
                />
                <label className="block text-sm mb-1 text-slate-500">Location</label>
                <input
                  value={newApplication.location}
                  onChange={(e) =>
                    setNewApplication({ ...newApplication, location: e.target.value })}
                  className="w-full mb-4 px-3 py-2 rounded-lg bg-white border border-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
                <label className="block text-sm mb-1 text-slate-500">Type</label>
                <input
                  value={newApplication.type}
                  onChange={(e) =>
                    setNewApplication({ ...newApplication, type: e.target.value })}
                  className="w-full mb-4 px-3 py-2 rounded-lg bg-white border border-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
                <label className="block text-sm mb-1 text-slate-500">Description</label>
                <input
                  value={newApplication.description}
                  onChange={(e) =>
                    setNewApplication({ ...newApplication, description: e.target.value })}
                  className="w-full mb-4 px-3 py-2 rounded-lg bg-white border border-slate-300 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                  required
                />
              </div>
            )}

            {!newApplication.newPosting && selectedPosting && (
              <div className="mb-8 p-4 bg-indigo-50 rounded-lg border border-indigo-200">
                <h3 className="font-medium mb-3 text-slate-900">Posting preview</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <p className="text-slate-400">Role</p>
                    <p className="font-medium text-slate-900">{selectedPosting.role || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Company</p>
                    <p className="font-medium text-slate-900">{selectedPosting.company || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Location</p>
                    <p className="font-medium text-slate-900">{selectedPosting.location || '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400">Type</p>
                    <p className="font-medium text-slate-900">{selectedPosting.type || '—'}</p>
                  </div>
                </div>
                <p className="mt-2 text-slate-400 line-clamp-3">
                  {selectedPosting.description || '—'}
                </p>
                <p className="mt-2 text-xs text-slate-400">
                  Posted: {new Date(selectedPosting.postedFrom).toLocaleDateString()} — {new Date(selectedPosting.postedTo).toLocaleDateString()}
                </p>
              </div>
            )}

            {selectedPosting ? null : (
              <p className="text-sm text-slate-500 mb-2">
                Role not in postings list? <a href="javascript:" className="text-indigo-500 underline" onClick={() => setNewApplication(prev => ({ ...prev, newPosting: true }))}>Add a new posting manually</a>
              </p>
            )}

            <div className="flex gap-3">
              <button onClick={handleCloseForm} className="flex-1 py-2 rounded-lg bg-slate-100 hover:bg-slate-100/80 text-sm font-medium text-slate-500">
                Cancel
              </button>
              <button onClick={handleSubmit} disabled={formSubmitting} className="flex-1 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-indigo-500 font-medium">
                {formSubmitting ? 'Creating...' : 'Create Application'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}