import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import client from '../api/client.js';
import StatusBadge from '../components/StatusBadge.jsx';
import { ToastProvider, useToast } from '../components/Toast.jsx';

const STATUSES = ['Applied', 'Interview', 'Offer', 'Reject'];

export default function ApplicationDetail() {
  const { id } = useParams();
  const [application, setApplication] = useState(null);
  const [error, setError] = useState('');
  const [generating, setGenerating] = useState(null); // 'cover_letter' | 'follow_up_email' | null
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const { addToast } = useToast();

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function load() {
    try {
      const { data } = await client.get(`/applications/${id}`);
      setApplication(data);
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to load application');
    }
  }

  async function handleGenerate(type) {
    setGenerating(type);
    try {
      await client.post(`/applications/${id}/drafts`, { type });
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to generate draft');
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to generate draft' });
    } finally {
      setGenerating(null);
    }
  }

  async function handleStatusChange(status) {
    setUpdatingStatus(true);
    try {
      await client.patch(`/applications/${id}/status`, { status });
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update status');
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to update status' });
    } finally {
      setUpdatingStatus(false);
    }
  }

  async function handleMarkSent(draftId) {
    try {
      await client.patch(`/applications/${id}/drafts/${draftId}/sent`);
      await load();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to update draft');
      addToast({ type: 'error', message: err.response?.data?.error || 'Failed to update draft' });
    }
  }

  if (error) return <div className="p-4 rounded-lg bg-red-100 text-red-800 mb-4">Error: {error}</div>;
  if (!application) return <div className="p-4 text-slate-400">Loading...</div>;

  return (
    <ToastProvider>
      <div className="min-h-screen max-w-3xl mx-auto px-4 py-10 bg-slate-50">
      <Link to="/" className="text-slate-400 hover:text-slate-500">&larr; Back to dashboard</Link>

      <div className="mt-4 mb-8">
        <h1 className="text-2xl font-semibold">
          {application.jobPosting.role} {application.jobPosting.company && `@ ${application.jobPosting.company}`}
        </h1>
        <p className="text-slate-400 mt-1">{application.jobPosting.location} · {application.jobPosting.type}</p>
        <div className="mt-3"><StatusBadge status={application.status} /></div>
      </div>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 shadow-sm">
        <h2 className="font-medium mb-3">Update status</h2>
        <div className="flex gap-2 flex-wrap">
          {STATUSES.map((s) => (
            <button
              key={s}
              disabled={updatingStatus || s === application.status}
              onClick={() => handleStatusChange(s)}
              className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 text-slate-900"
            >
              {s}
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white border border-slate-200 rounded-2xl p-6 mb-6 shadow-sm">
        <h2 className="font-medium mb-3">AI drafts</h2>
        {error && (
          <div className="bg-red-100 text-red-800 mb-4 rounded-lg p-3">
            <strong>Error:</strong> {error}
          </div>
        )}
        <div className="flex gap-2 mb-4">
          <button
            disabled={generating !== null}
            onClick={() => handleGenerate('cover_letter')}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-indigo-500 disabled:opacity-50"
          >
            {generating === 'cover_letter' ? 'Generating...' : 'Generate cover letter'}
          </button>
          <button
            disabled={generating !== null}
            onClick={() => handleGenerate('follow_up_email')}
            className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-indigo-500 disabled:opacity-50"
          >
            {generating === 'follow_up_email' ? 'Generating...' : 'Generate follow-up email'}
          </button>
        </div>

        <div className="space-y-4">
          {application.drafts.map((d) => (
            <div key={d.id} className="border border-slate-200 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs uppercase tracking-wide text-slate-400">
                  {d.type.replace('_', ' ')} · {d.status}
                </span>
                {d.status === 'draft' && (
                  <button
                    onClick={() => handleMarkSent(d.id)}
                    className="text-xs text-indigo-400 hover:text-indigo-300"
                  >
                    Mark as sent
                  </button>
                )}
              </div>
              <p className="text-sm whitespace-pre-wrap text-slate-300">{d.contents}</p>
            </div>
          ))}
          {application.drafts.length === 0 && (
            <p className="text-sm text-slate-400">No drafts generated yet.</p>
          )}
        </div>
      </section>
    </div>
  );
}