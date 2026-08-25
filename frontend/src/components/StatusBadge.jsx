const COLORS = {
  Applied: 'bg-blue-50 text-blue-700 border border-blue-200',
  Interview: 'bg-amber-50 text-amber-700 border border-amber-200',
  Offer: 'bg-green-50 text-green-700 border border-green-200',
  Reject: 'bg-red-50 text-red-700 border border-red-200',
};

export default function StatusBadge({ status }) {
  return (
    <span
      className={`inline-block px-3 py-1 rounded-full text-xs font-medium border ${
        COLORS[status] || 'bg-slate-100 text-slate-500 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
}