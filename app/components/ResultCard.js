export default function ResultCard({ title, value, sub }) {
  return (
    <div className="stat-card">
      <p className="card-title">{title}</p>
      <h2 className="card-value">{value}</h2>
      {sub && <p className="card-sub">{sub}</p>}
    </div>
  );
}