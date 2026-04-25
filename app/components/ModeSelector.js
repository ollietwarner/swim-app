"use client";

export default function ModeSelector({ mode, setMode }) {
  const modes = [
    "Dashboard",
    "Pace Calculator",
    "Race Log",
    "Training Log",
    "Summaries",
    "Graphs",
    "Settings",
  ];

  return (
    <select
      className="mode-select"
      value={mode}
      onChange={(e) => setMode(e.target.value)}
    >
      {modes.map((m) => (
        <option key={m}>{m}</option>
      ))}
    </select>
  );
}