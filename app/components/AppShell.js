"use client";

import { useEffect, useState } from "react";
import Dashboard from "./Dashboard";
import PaceCalculator from "./PaceCalculator";
import RaceLog from "./RaceLog";
import TrainingLog from "./TrainingLog";
import Graphs from "./Graphs";
import PlaceholderScreen from "./PlaceholderScreen";

const navItems = [
  { name: "Dashboard", label: "Home", icon: "⌂" },
  { name: "Pace Calculator", label: "Calculator", icon: "▦" },
  { name: "Training Log", label: "Log", icon: "✎" },
  { name: "Graphs", label: "Graphs", icon: "▥" },
  { name: "More", label: "More", icon: "•••" },
];

export default function AppShell() {
  const [mode, setMode] = useState("Dashboard");
  const [trainingLogs, setTrainingLogs] = useState([]);
  const [raceLogs, setRaceLogs] = useState([]);

  useEffect(() => {
    const savedTraining = localStorage.getItem("trainingLogs");
    const savedRaces = localStorage.getItem("raceLogs");

    if (savedTraining) setTrainingLogs(JSON.parse(savedTraining));
    if (savedRaces) setRaceLogs(JSON.parse(savedRaces));
  }, []);

  useEffect(() => {
    localStorage.setItem("trainingLogs", JSON.stringify(trainingLogs));
  }, [trainingLogs]);

  useEffect(() => {
    localStorage.setItem("raceLogs", JSON.stringify(raceLogs));
  }, [raceLogs]);

  const renderScreen = () => {
    switch (mode) {
      case "Dashboard":
        return (
          <Dashboard
            setMode={setMode}
            trainingLogs={trainingLogs}
            raceLogs={raceLogs}
          />
        );

      case "Pace Calculator":
        return <PaceCalculator />;

      case "Training Log":
        return (
          <TrainingLog
            trainingLogs={trainingLogs}
            setTrainingLogs={setTrainingLogs}
          />
        );

      case "Race Log":
        return (
          <RaceLog
            raceLogs={raceLogs}
            setRaceLogs={setRaceLogs}
          />
        );

      case "Graphs":
        return (
          <Graphs
            trainingLogs={trainingLogs}
            raceLogs={raceLogs}
          />
        );

      case "More":
        return <PlaceholderScreen title="More" setMode={setMode} />;

      default:
        return (
          <Dashboard
            setMode={setMode}
            trainingLogs={trainingLogs}
            raceLogs={raceLogs}
          />
        );
    }
  };

  return (
    <div className="app">
      <main className="screen">{renderScreen()}</main>

      <nav className="bottom-nav">
        {navItems.map((item) => (
          <button
            key={item.name}
            className={`nav-item ${mode === item.name ? "active" : ""}`}
            onClick={() => setMode(item.name)}
          >
            <span className="nav-icon">{item.icon}</span>
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}