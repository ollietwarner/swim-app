"use client";

import React, { useState } from "react";
import "./racelog.css";

const events = [
  "50 Free", "100 Free", "200 Free", "400 Free",
  "50 Back", "100 Back", "200 Back",
  "50 Breast", "100 Breast", "200 Breast",
  "50 Fly", "100 Fly", "200 Fly",
  "100 IM", "200 IM", "400 IM",
];

export default function RaceLog({ raceLogs = [], setRaceLogs }) {
  const [event, setEvent] = useState("100 Free");
  const [date, setDate] = useState("");
  const [meet, setMeet] = useState("");
  const [course, setCourse] = useState("SCM");
  const [finalTime, setFinalTime] = useState("");
  const [splitsText, setSplitsText] = useState("");

  function addRace() {
    if (!finalTime.trim()) return;

    const splits = splitsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const newRace = {
      id: Date.now(),
      event,
      date,
      meet,
      course,
      finalTime,
      finalSeconds: parseTimeToSeconds(finalTime),
      splits,
      splitSeconds: splits.map(parseTimeToSeconds),
      createdAt: new Date().toISOString(),
    };

    setRaceLogs([newRace, ...raceLogs]);

    setDate("");
    setMeet("");
    setFinalTime("");
    setSplitsText("");
  }

  function deleteRace(id) {
    setRaceLogs(raceLogs.filter((race) => race.id !== id));
  }

  return (
    <div className="race-page">
      <div className="race-header">
        <p className="race-kicker">Race performance</p>
        <h1 className="race-title">Race Log</h1>
        <p className="race-subtitle">
          Save race times and splits so the Graphs section can analyse pacing properly.
        </p>
      </div>

      <section className="race-card">
        <p className="race-card-label">Add race</p>
        <h2 className="race-card-title">Race details</h2>

        <div className="race-form">
          <label>
            Event
            <select value={event} onChange={(e) => setEvent(e.target.value)}>
              {events.map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
          </label>

          <label>
            Date
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </label>

          <label>
            Meet / gala
            <input
              value={meet}
              onChange={(e) => setMeet(e.target.value)}
              placeholder="Kent Champs, Club Champs..."
            />
          </label>

          <label>
            Course
            <select value={course} onChange={(e) => setCourse(e.target.value)}>
              <option>SCM</option>
              <option>LCM</option>
              <option>SCY</option>
            </select>
          </label>

          <label>
            Final time
            <input
              value={finalTime}
              onChange={(e) => setFinalTime(e.target.value)}
              placeholder="58.40 or 1:04.32"
            />
          </label>

          <label className="race-full">
            Splits
            <input
              value={splitsText}
              onChange={(e) => setSplitsText(e.target.value)}
              placeholder="28.40, 30.00"
            />
          </label>

          <button className="race-add-button" onClick={addRace}>
            Add race
          </button>
        </div>
      </section>

      <section className="race-card">
        <p className="race-card-label">Saved races</p>
        <h2 className="race-card-title">Race history</h2>

        {raceLogs.length === 0 ? (
          <div className="race-empty">
            <h3>No races logged yet</h3>
            <p>Add a race and your split data will feed into Graphs.</p>
          </div>
        ) : (
          <div className="race-list">
            {raceLogs.map((race) => (
              <div className="race-row" key={race.id}>
                <div>
                  <strong>{race.event}</strong>
                  <p>
                    {race.date || "No date"} · {race.course}
                    {race.meet ? ` · ${race.meet}` : ""}
                  </p>

                  {race.splits?.length > 0 && (
                    <div className="race-splits">
                      {race.splits.map((split, index) => (
                        <span key={index}>{split}</span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="race-row-right">
                  <strong>{race.finalTime}</strong>
                  <button onClick={() => deleteRace(race.id)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function parseTimeToSeconds(value) {
  if (!value) return 0;

  const text = String(value).trim();

  if (!text.includes(":")) {
    return Number(text) || 0;
  }

  const parts = text.split(":").map(Number);

  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }

  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }

  return 0;
}