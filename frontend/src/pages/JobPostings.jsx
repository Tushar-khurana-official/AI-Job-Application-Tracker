import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import client from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function JobPostings() {
  const [postings, setPostings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadPostings();
    // Auto-sync external jobs if none exist (defense in depth)
    ;(async () => {
      console.log('🔍 Auto-sync check: postings count =', postings.length);
      if (postings.length === 0) {
        console.log('🔍 Auto-sync trigger: no postings, calling sync-external');
        try {
          const { data } = await client.post('/postings/sync-external');
          console.log('🔍 Auto-sync result:', data);
          await loadPostings();
          console.log('🔍 Auto-sync re-load: postings count =', postings.length);
        } catch (err) {
          console.error('🔍 Auto-sync error:', err.response?.data?.error || err.message);
        }
      }
    })();
  }, []);

  async function loadPostings() {
    setLoading(true);
    try {
      const { data } = await client.get('/postings');
      setPostings(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load job postings');
    } finally {
      setLoading(false);
    }
  }

  const [applyConf, setApplyConf] = useState(null);

  function handleApply(postingId) {
    const posting = postings.find((p) => p.id === postingId);
    if (!posting) return;

    // If external posting, open the apply URL in a new tab
    if (posting.source === 'external' && posting.applyUrl) {
      window.open(posting.applyUrl, '_blank', { noreferrer: 'noopener' });
      return;
    }

    // If internal posting, use ConfirmDialog
    setApplyConf(postingId);
  }

  function getMyStatus(postingId) {
    const myApp = postings.find((p) => p.myApplication?.id);
    if (!myApp) return null;
    return myApp.myApplication.status;
  }

  if (loading) {
    return <p className="text-slate-400">Loading job postings...</p>;
  }
  if (error) {
    return <p className="text-red-600">{error}</p>;
  }

  return (
    <div className="min-h-screen max-w-4xl mx-auto px-4 py-10 bg-slate-50">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">Job Postings</h1>
        <div className="flex gap-3">
          <button
            onClick={() => navigate('/')}
            className="text-slate-400 hover:text-slate-500"
          >
            ← Back to Applications
          </button>
          <button
            onClick={() => loadPostings()}
            className="text-sm text-indigo-600 hover:text-indigo-700"
          >
            Refresh real jobs
          </button>
        </div>
      </div>

      {postings.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-slate-500 text-center shadow-sm">
          No job postings yet. <a href="/import/postings" className="text-indigo-600 hover-underline">Import job postings</a> to get started.
        </div>
      )}

      <div className="space-y-4">
        {postings.map((p) => (
          <div
            key={p.id}
            className="block bg-white border border-slate-200 rounded-xl p-5 hover:border-indigo-300 transition shadow-sm"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-slate-900">
                  {p.role || 'Unknown role'}
                  {p.company ? ` @ ${p.company}` : ''}
                </p>
                <p className="text-sm text-slate-400">
                  {p.location || 'Location unknown'}
                </p>
                <p className="text-xs text-slate-500">
                  Type: {p.type || '—'}
                </p>
                <p className="text-sm text-slate-400 line-clamp-3">
                  {p.description || 'No description'}
                </p>
              </div>
              <div>
                <StatusBadge
                  status={getMyStatus(p.id) || 'Applied'}
                />
                {p.myApplication ? (
                  <Link
                    to={`/applications/${p.myApplication.id}`}
                    className="inline-flex items-center rounded-md border border-indigo-600 text-indigo-600 hover:bg-indigo-50 hover:text-indigo-700 px-3 py-1.5 text-sm font-medium"
                  >
                    View Application
                  </Link>
                ) : (
                  <button
                    onClick={() => handleApply(p.id)}
                    className="w-full py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 font-medium"
                  >
                    Apply
                  </button>
                )}
                <ConfirmDialog
                  show={applyConf && applyConf === p.id}
                  setShow={() => setApplyConf(null)}
                  title="Confirm Application"
                  message={`Apply to ${p.role} at ${p.company}?`}
                  onConfirm={() => {
                    client.post('/applications', {
                      jobPostingId: p.id,
                    })
                      .then((res) => {
                        navigate(`/applications/${res.data.id}`);
                      })
                      .catch((err) => {
                        setError(err.response?.data?.error || 'Failed to create application');
                      });
                    setApplyConf(null);
                  }}
                  onCancel={() => setApplyConf(null)}
                  // variant defaults to 'neutral' (indigo); removed confirmType prop
                />
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}