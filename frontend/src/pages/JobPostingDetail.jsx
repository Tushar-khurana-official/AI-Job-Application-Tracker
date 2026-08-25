import { useEffect, useState } from 'react';
import { useParams, Link, Navigate } from 'react-router-dom';
import client from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import ConfirmDialog from '../components/ConfirmDialog.jsx';

export default function JobPostingDetail() {
  const { id } = useParams();
  const [posting, setPosting] = useState(null);
  const [applyConf, setApplyConf] = useState(null);

  function handleApplyConfirmed() {
    client.post('/applications', {
      jobPostingId: posting.id,
    })
      .then((res) => {
        navigate(`/applications/${res.data.id}`);
      })
      .catch((err) => {
        setError(err.response?.data?.error || 'Failed to create application');
      });
    setApplyConf(null);
  }
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    loadPosting();
  }, []);

  async function loadPosting() {
    setLoading(true);
    try {
      const { data } = await client.get(`/postings/${id}`);
      setPosting(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load job posting');
      navigate('/postings');
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return <p className="text-slate-400">Loading job posting...</p>;
  }
  if (error) {
    return <p className="text-red-600">{error}</p>;
  }
  if (!posting) {
    return <Navigate to="/postings" replace />;
  }

  // Check if current user already applied
  const myApplication = posting.myApplication;

  return (
    <div className="min-h-screen max-w-4xl mx-auto px-4 py-10 bg-slate-50">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-semibold">
          {posting.role && posting.company ? `${posting.role} at ${posting.company}` : 'Job Posting'}
        </h1>
        <button onClick={() => navigate('/postings')} className="text-slate-400 hover:text-slate-500">
          ← Back to postings
        </button>
      </div>

      {myApplication ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-6 mb-8 shadow-sm">
          <h2 className="text-xl font-semibold mb-4">Your application</h2>
          <p className="text-slate-400">
            You have already applied to this posting. Your current status: <strong>
              {myApplication.status}
            </strong>
          </p>
          <p className="text-slate-400">
            Applied on: {new Date(myApplication.applicationDate).toLocaleDateString()}
          </p>
          <Link
            to={`/applications/${myApplication.id}`}
            className="text-indigo-400 hover:text-indigo-300"
          >
            View your application detail
          </Link>
        </div>
      ) : (
        <div>
          <h2 className="text-2xl font-semibold mb-4">
            {posting.role && posting.company ? `${posting.role} at ${posting.company}` : 'Job Posting'}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
            <div>
              <p className="text-slate-400">Role</p>
              <p className="font-medium text-slate-900">{posting.role || '—'}</p>
            </div>
            <div>
              <p className="text-slate-400">Company</p>
              <p className="font-medium text-slate-900">{posting.company || '—'}</p>
            </div>
            <div>
              <p className="text-slate-400">Location</p>
              <p className="font-medium text-slate-900">{posting.location || '—'}</p>
            </div>
            <div>
              <p className="text-slate-400">Type</p>
              <p className="font-medium text-slate-900">{posting.type || '—'}</p>
            </div>
          </div>

          <div className="mb-6">
            <p className="text-slate-400">Description</p>
            <p className="text-slate-300 line-clamp-6">{posting.description || '—'}</p>
          </div>

          {posting.postedFrom && posting.postedTo ? (
            <div>
              <p className="text-slate-400">Posting period</p>
              <p>
                {new Date(posting.postedFrom).toLocaleDateString()} —{' '}
                {new Date(posting.postedTo).toLocaleDateString()}
              </p>
            </div>
          ) : null}

          <div>
            <p className="text-slate-400">Application count</p>
            <p>{posting.applicationCount || 0} applications</p>
          </div>

{myApplication ? null : (
            <div>
              {posting.source === 'external' ? (
                // External posting: show real apply URL link
                posting.applyUrl ? (
                  <a
                    href={posting.applyUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-2 rounded-lg bg-emerald-100 text-emerald-700 hover:bg-emerald-200 font-medium mt-4 text-center"
                  >
                    Apply on company site ↗
                  </a>
                ) : (
                  <p className="text-sm text-emerald-500 mt-4">Live listing — no apply URL available</p>
                )
              ) : (
                // Internal posting: show Apply button
                <div>
                  <button
                    onClick={() => setApplyConf(posting.id)}
                    className="w-full py-2 rounded-lg bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-50 font-medium mt-4 text-center"
                  >
                    Apply
                  </button>
                  <ConfirmDialog
                    show={applyConf && applyConf === posting.id}
                    setShow={() => setApplyConf(null)}
                    title="Confirm Application"
                    message={`Apply to ${posting.role} at ${posting.company}?`}
                    onConfirm={handleApplyConfirmed}
                    onCancel={() => setApplyConf(null)}
                    // variant defaults to 'neutral' (indigo); removed confirmType prop
                  />
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}