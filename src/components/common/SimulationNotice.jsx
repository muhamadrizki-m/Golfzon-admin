export default function SimulationNotice({ children }) {
  return (
    <div className="simulation-notice" role="status">
      <strong>DATA SIMULASI</strong>
      <span>{children}</span>
    </div>
  );
}
