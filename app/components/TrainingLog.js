"use client";

import { useMemo, useState, useEffect } from "react";

const STORAGE_KEY = "swim-app-training-log-v4";

const SESSION_TYPES = ["Swim", "Gym", "Mobility", "Race Prep"];
const FEEL_OPTIONS = ["Sharp", "Fresh", "Good", "Heavy", "Tired", "Rough"];

const TAG_OPTIONS = [
  "Sprint",
  "Race Pace",
  "Threshold",
  "Aerobic",
  "Technique",
  "IM",
  "Recovery",
  "Strength",
  "Mobility",
];

const PACE_OPTIONS = [
  "Easy",
  "50 pace",
  "100 pace",
  "200 pace",
  "400 pace",
  "800 pace",
  "1500 pace",
];

const CATEGORY_COLORS = {
  Recovery: "recovery",
  Aerobic: "aerobic",
  Threshold: "threshold",
  VO2: "vo2",
  "Race Pace": "racepace",
  Lactate: "lactate",
  Sprint: "sprint",
  Technique: "technique",
  IM: "im",
  Strength: "strength",
  Mobility: "mobility",
  Mixed: "mixed",
};

const emptySwimSet = {
  reps: "",
  distance: "",
  unit: "m",
  stroke: "Free",
  pace: "Easy",
  sendOff: "",
  notes: "",
};

const emptyGymExercise = {
  name: "",
  sets: "",
  reps: "",
  load: "",
  notes: "",
};

const emptyMobilityMove = {
  name: "",
  sets: "",
  duration: "",
  notes: "",
};

const emptyRacePrepDrill = {
  name: "",
  reps: "",
  distance: "",
  unit: "m",
  focus: "",
  notes: "",
};

function haptic(ms = 8) {
  if (typeof window !== "undefined" && navigator.vibrate) {
    navigator.vibrate(ms);
  }
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function uid() {
  return crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
}

function number(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function createBlankSession(type = "Swim") {
  return {
    id: uid(),
    date: todayISO(),
    type,
    title: "",
    feel: "Good",
    rpe: "",
    tags: [],
    notes: "",
    summary: "",
    swimSets: [{ ...emptySwimSet }],
    gymExercises: [{ ...emptyGymExercise }],
    mobilityMoves: [{ ...emptyMobilityMove }],
    racePrepDrills: [{ ...emptyRacePrepDrill }],
    summaryAnswers: {
      goal: "",
      good: "",
      hard: "",
      keyNumbers: "",
      change: "",
      rating: "",
    },
  };
}

function loadSessions() {
  if (typeof window === "undefined") return [];

  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : [];
  } catch {
    return [];
  }
}

function swimSetDistance(set) {
  return number(set.reps) * number(set.distance);
}

function racePrepDistance(drill) {
  return number(drill.reps) * number(drill.distance);
}

function parseSendOff(value) {
  if (!value) return 0;

  const clean = String(value).trim();

  if (clean.includes(":")) {
    const [m, s] = clean.split(":");
    return number(m) * 60 + number(s);
  }

  if (clean.includes(".")) {
    const [m, s] = clean.split(".");
    return number(m) * 60 + number(String(s).padEnd(2, "0"));
  }

  return number(clean) * 60;
}

function formatSendOff(value) {
  const seconds = parseSendOff(value);
  if (!seconds) return "";

  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;

  return secs ? `${mins}:${String(secs).padStart(2, "0")}` : `${mins}:00`;
}

function cleanSendOffInput(value) {
  return String(value).replace(/[^0-9.]/g, "");
}

function sessionDistance(session) {
  if (session.type === "Swim") {
    return (session.swimSets || []).reduce((sum, set) => sum + swimSetDistance(set), 0);
  }

  if (session.type === "Race Prep") {
    return (session.racePrepDrills || []).reduce((sum, drill) => sum + racePrepDistance(drill), 0);
  }

  return 0;
}

function formatDate(date) {
  if (!date) return "No date";

  return new Date(`${date}T12:00:00`).toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}

function getWeekStart(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function classifySwimSet(set, sessionRpe) {
  const reps = number(set.reps);
  const distance = number(set.distance);
  const total = reps * distance;
  const pace = set.pace || "Easy";
  const stroke = set.stroke || "Free";

  const hasRpe = sessionRpe !== "" && sessionRpe !== null && sessionRpe !== undefined;
  const rpe = hasRpe ? number(sessionRpe) : null;

  const sendOffSeconds = parseSendOff(set.sendOff);
  const sendOffPer50 = sendOffSeconds && distance ? sendOffSeconds / (distance / 50) : 0;

  if (!reps || !distance) return "Mixed";
  if (stroke === "IM") return "IM";
  if (["Drill", "Kick", "Pull"].includes(stroke)) return "Technique";

  const highRpe = rpe !== null && rpe >= 8;
  const lowRpe = rpe !== null && rpe <= 3;

  const veryShort = distance <= 25;
  const short = distance <= 50;
  const medium = distance >= 75 && distance <= 150;
  const long = distance >= 200;

  const tightRest =
    sendOffPer50 > 0 &&
    ((pace === "200 pace" && sendOffPer50 <= 60) ||
      (pace === "400 pace" && sendOffPer50 <= 55) ||
      ((pace === "800 pace" || pace === "1500 pace") && sendOffPer50 <= 60));

  const generousRest =
    sendOffPer50 > 0 &&
    ((pace === "50 pace" && sendOffPer50 >= 60) ||
      (pace === "100 pace" && sendOffPer50 >= 55) ||
      (pace === "200 pace" && sendOffPer50 >= 70));

  if (pace === "Easy") {
    if (lowRpe) return "Recovery";
    if (total >= 1200) return "Aerobic";
    return "Recovery";
  }

  if (pace === "50 pace") {
    if (veryShort) return "Sprint";
    if (short && reps <= 12 && generousRest) return "Sprint";
    return "Lactate";
  }

  if (pace === "100 pace") {
    if (short && total <= 800 && generousRest) return "Race Pace";
    if (short && reps >= 12) return "Lactate";
    if (highRpe) return "Lactate";
    return "Race Pace";
  }

  if (pace === "200 pace") {
    if (total >= 900 && tightRest) return "Threshold";
    if (total >= 1400) return "Threshold";
    if (medium && reps >= 8) return "Threshold";
    if (highRpe && short) return "Lactate";
    return "Race Pace";
  }

  if (pace === "400 pace") {
    if (highRpe) return "VO2";
    if (total >= 1000) return "Threshold";
    if (medium || long) return "VO2";
    return "Threshold";
  }

  if (pace === "800 pace") {
    if (highRpe || tightRest) return "Threshold";
    if (total >= 1200) return "Aerobic";
    return "Threshold";
  }

  if (pace === "1500 pace") {
    if (highRpe || tightRest) return "Threshold";
    return "Aerobic";
  }

  if (total >= 1800) return "Aerobic";
  if (short && reps <= 8) return "Sprint";

  return "Mixed";
}

function getSessionCategories(session) {
  const totals = {};

  if (session.type === "Gym") {
    totals.Strength = 1;
    return totals;
  }

  if (session.type === "Mobility") {
    totals.Mobility = 1;
    return totals;
  }

  if (session.type === "Race Prep") {
    totals["Race Pace"] = sessionDistance(session) || 1;
    return totals;
  }

  if (session.type === "Swim") {
    (session.swimSets || []).forEach((set) => {
      const distance = swimSetDistance(set);
      if (!distance) return;

      const category = classifySwimSet(set, session.rpe);
      totals[category] = (totals[category] || 0) + distance;
    });
  }

  return totals;
}

function getAutoTags(session) {
  return Object.keys(getSessionCategories(session));
}

function buildSummary(session, answers) {
  const distance = sessionDistance(session);

  const categories = Object.entries(getSessionCategories(session))
    .map(([key, value]) => (value > 1 ? `${key}: ${value}m` : key))
    .join(", ");

  const parts = [];

  if (answers.goal) parts.push(`Goal: ${answers.goal}`);
  if (distance) parts.push(`Total distance: ${distance}m.`);
  if (categories) parts.push(`Session focus: ${categories}.`);
  if (answers.good) parts.push(`What felt good: ${answers.good}`);
  if (answers.hard) parts.push(`What felt hard: ${answers.hard}`);
  if (answers.keyNumbers) parts.push(`Key numbers: ${answers.keyNumbers}`);
  if (answers.change) parts.push(`Next time: ${answers.change}`);
  if (answers.rating) parts.push(`Overall rating: ${answers.rating}/10.`);

  return parts.join("\n");
}

export default function TrainingLog() {
  const [sessions, setSessions] = useState(loadSessions);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(createBlankSession());
  const [expandedId, setExpandedId] = useState(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");

  useEffect(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    }
  }, [sessions]);

  const weeklyTotal = useMemo(() => {
    const weekStart = getWeekStart();

    return sessions.reduce((sum, session) => {
      const sessionDate = new Date(`${session.date}T12:00:00`);
      return sessionDate >= weekStart ? sum + sessionDistance(session) : sum;
    }, 0);
  }, [sessions]);

  const weeklyCategories = useMemo(() => {
    const weekStart = getWeekStart();
    const totals = {};

    sessions.forEach((session) => {
      const sessionDate = new Date(`${session.date}T12:00:00`);
      if (sessionDate < weekStart) return;

      Object.entries(getSessionCategories(session)).forEach(([key, value]) => {
        totals[key] = (totals[key] || 0) + value;
      });
    });

    return totals;
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    return sessions
      .filter((session) => filter === "All" || session.type === filter)
      .filter((session) => {
        const autoTags = getAutoTags(session);

        const text = [
          session.title,
          session.type,
          session.notes,
          session.summary,
          ...(session.tags || []),
          ...autoTags,
        ]
          .join(" ")
          .toLowerCase();

        return text.includes(query.toLowerCase());
      })
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  }, [sessions, filter, query]);

  function startAdd(type = "Swim") {
    haptic();
    setDraft(createBlankSession(type));
    setEditingId(null);
    setIsAdding(true);
  }

  function startEdit(session) {
    haptic();
    setDraft(JSON.parse(JSON.stringify(session)));
    setEditingId(session.id);
    setIsAdding(true);
  }

  function saveSession() {
    haptic(12);

    const autoTags = getAutoTags(draft);
    const manualTags = draft.tags || [];

    const cleaned = {
      ...draft,
      title: draft.title || `${draft.type} session`,
      tags: Array.from(new Set([...manualTags, ...autoTags])),
    };

    if (editingId) {
      setSessions((old) => old.map((session) => (session.id === editingId ? cleaned : session)));
    } else {
      setSessions((old) => [cleaned, ...old]);
    }

    setIsAdding(false);
    setEditingId(null);
    setDraft(createBlankSession());
  }

  function deleteSession(id) {
    haptic();
    setSessions((old) => old.filter((session) => session.id !== id));
  }

  function duplicateSession(session) {
    haptic();

    const copy = {
      ...JSON.parse(JSON.stringify(session)),
      id: uid(),
      date: todayISO(),
      title: `${session.title || session.type} copy`,
    };

    setSessions((old) => [copy, ...old]);
  }

  function updateDraft(key, value) {
    setDraft((old) => ({ ...old, [key]: value }));
  }

  function updateArrayItem(arrayKey, index, key, value) {
    setDraft((old) => {
      const next = [...(old[arrayKey] || [])];
      next[index] = { ...next[index], [key]: value };
      return { ...old, [arrayKey]: next };
    });
  }

  function addArrayItem(arrayKey, blank) {
    haptic();

    setDraft((old) => ({
      ...old,
      [arrayKey]: [...(old[arrayKey] || []), { ...blank }],
    }));
  }

  function removeArrayItem(arrayKey, index) {
    haptic();

    setDraft((old) => ({
      ...old,
      [arrayKey]: old[arrayKey].filter((_, i) => i !== index),
    }));
  }

  function toggleTag(tag) {
    haptic();

    setDraft((old) => {
      const tags = old.tags || [];

      return {
        ...old,
        tags: tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag],
      };
    });
  }

  function generateSessionSummary() {
    haptic();
    const summary = buildSummary(draft, draft.summaryAnswers || {});
    setDraft((old) => ({ ...old, summary }));
  }

  return (
    <main className="training-log">
      <section className="log-header">
        <div>
          <div className="eyebrow">📘 Training history</div>
          <h1>Training Log</h1>
          <p>Track sessions, sets, effort, notes and progress.</p>
        </div>

        <button className="add-session-button" onClick={() => startAdd("Swim")}>
          +
        </button>
      </section>

      <section className="week-card log-stats">
        <div>
          <p className="section-label">This week</p>
          <strong>{weeklyTotal}m</strong>
          <span>Total swim / race prep distance</span>
        </div>

        <div>
          <p className="section-label">Sessions</p>
          <strong>{sessions.length}</strong>
          <span>Saved so far</span>
        </div>
      </section>

      {Object.keys(weeklyCategories).length > 0 && (
        <section className="category-summary">
          {Object.entries(weeklyCategories).map(([category, value]) => (
            <div className={`category-pill ${CATEGORY_COLORS[category] || "mixed"}`} key={category}>
              <span>{category}</span>
              <strong>{value > 1 ? `${value}m` : "✓"}</strong>
            </div>
          ))}
        </section>
      )}

      <section className="log-controls">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search sessions..." />

        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option>All</option>
          {SESSION_TYPES.map((type) => (
            <option key={type}>{type}</option>
          ))}
        </select>
      </section>

      {isAdding && (
        <section className="session-editor">
          <div className="editor-top">
            <h2>{editingId ? "Edit session" : "Add session"}</h2>
            <button onClick={() => setIsAdding(false)}>×</button>
          </div>

          <div className="input-grid">
            <Field label="Date">
              <input type="date" value={draft.date} onChange={(e) => updateDraft("date", e.target.value)} />
            </Field>

            <Field label="Session type">
              <select value={draft.type} onChange={(e) => updateDraft("type", e.target.value)}>
                {SESSION_TYPES.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </Field>

            <Field label="Title">
              <input
                value={draft.title}
                onChange={(e) => updateDraft("title", e.target.value)}
                placeholder="e.g. Main breaststroke set"
              />
            </Field>

            <Field label="RPE /10">
              <input
                value={draft.rpe}
                onChange={(e) => updateDraft("rpe", e.target.value.replace(/[^0-9.]/g, ""))}
                placeholder="7"
                inputMode="decimal"
              />
            </Field>
          </div>

          <div className="feel-row">
            {FEEL_OPTIONS.map((feel) => (
              <button
                key={feel}
                className={draft.feel === feel ? "feel-chip active" : "feel-chip"}
                onClick={() => updateDraft("feel", feel)}
              >
                {feel}
              </button>
            ))}
          </div>

          <section className="manual-tags-card">
            <div className="manual-tags-title">
              <strong>Extra focus tags</strong>
              <span>Optional — the app classifies each set automatically.</span>
            </div>

            <div className="tag-row">
              {TAG_OPTIONS.map((tag) => (
                <button
                  key={tag}
                  className={draft.tags?.includes(tag) ? "tag-chip active" : "tag-chip"}
                  onClick={() => toggleTag(tag)}
                >
                  {tag}
                </button>
              ))}
            </div>
          </section>

          {draft.type === "Swim" && (
            <SessionBlock
              title={`Swim sets — total ${sessionDistance(draft)}m`}
              onAdd={() => addArrayItem("swimSets", emptySwimSet)}
            >
              {draft.swimSets.map((set, index) => {
                const category = classifySwimSet(set, draft.rpe);

                return (
                  <div className="set-card" key={index}>
                    <div className="set-grid">
                      <input
                        placeholder="Reps"
                        value={set.reps}
                        inputMode="numeric"
                        onChange={(e) =>
                          updateArrayItem("swimSets", index, "reps", e.target.value.replace(/\D/g, ""))
                        }
                      />

                      <input
                        placeholder="Distance"
                        value={set.distance}
                        inputMode="numeric"
                        onChange={(e) =>
                          updateArrayItem("swimSets", index, "distance", e.target.value.replace(/\D/g, ""))
                        }
                      />

                      <select
                        value={set.unit}
                        onChange={(e) => updateArrayItem("swimSets", index, "unit", e.target.value)}
                      >
                        <option>m</option>
                        <option>y</option>
                      </select>

                      <select
                        value={set.stroke}
                        onChange={(e) => updateArrayItem("swimSets", index, "stroke", e.target.value)}
                      >
                        <option>Free</option>
                        <option>Back</option>
                        <option>Breast</option>
                        <option>Fly</option>
                        <option>IM</option>
                        <option>Kick</option>
                        <option>Pull</option>
                        <option>Drill</option>
                      </select>

                      <select
                        value={set.pace}
                        onChange={(e) => updateArrayItem("swimSets", index, "pace", e.target.value)}
                      >
                        {PACE_OPTIONS.map((pace) => (
                          <option key={pace}>{pace}</option>
                        ))}
                      </select>

                      <input
                        placeholder="Send-off"
                        value={set.sendOff}
                        inputMode="decimal"
                        onChange={(e) =>
                          updateArrayItem("swimSets", index, "sendOff", cleanSendOffInput(e.target.value))
                        }
                        onBlur={(e) =>
                          updateArrayItem("swimSets", index, "sendOff", formatSendOff(e.target.value))
                        }
                      />
                    </div>

                    <input
                      className="wide-input"
                      placeholder="Set notes"
                      value={set.notes}
                      onChange={(e) => updateArrayItem("swimSets", index, "notes", e.target.value)}
                    />

                    <div className="set-footer">
                      <span>
                        {swimSetDistance(set)}
                        {set.unit}
                      </span>

                      <span className={`auto-tag ${CATEGORY_COLORS[category] || "mixed"}`}>{category}</span>

                      <button onClick={() => removeArrayItem("swimSets", index)}>Remove</button>
                    </div>
                  </div>
                );
              })}
            </SessionBlock>
          )}

          {draft.type === "Gym" && (
            <SessionBlock title="Gym exercises" onAdd={() => addArrayItem("gymExercises", emptyGymExercise)}>
              {draft.gymExercises.map((exercise, index) => (
                <div className="set-card" key={index}>
                  <div className="set-grid gym-grid">
                    <input
                      placeholder="Exercise"
                      value={exercise.name}
                      onChange={(e) => updateArrayItem("gymExercises", index, "name", e.target.value)}
                    />
                    <input
                      placeholder="Sets"
                      value={exercise.sets}
                      inputMode="numeric"
                      onChange={(e) =>
                        updateArrayItem("gymExercises", index, "sets", e.target.value.replace(/\D/g, ""))
                      }
                    />
                    <input
                      placeholder="Reps"
                      value={exercise.reps}
                      inputMode="numeric"
                      onChange={(e) =>
                        updateArrayItem("gymExercises", index, "reps", e.target.value.replace(/\D/g, ""))
                      }
                    />
                    <input
                      placeholder="Load"
                      value={exercise.load}
                      onChange={(e) => updateArrayItem("gymExercises", index, "load", e.target.value)}
                    />
                  </div>

                  <input
                    className="wide-input"
                    placeholder="Exercise notes"
                    value={exercise.notes}
                    onChange={(e) => updateArrayItem("gymExercises", index, "notes", e.target.value)}
                  />

                  <div className="set-footer">
                    <span>
                      {exercise.sets || 0} × {exercise.reps || 0}
                    </span>
                    <button onClick={() => removeArrayItem("gymExercises", index)}>Remove</button>
                  </div>
                </div>
              ))}
            </SessionBlock>
          )}

          {draft.type === "Mobility" && (
            <SessionBlock title="Mobility movements" onAdd={() => addArrayItem("mobilityMoves", emptyMobilityMove)}>
              {draft.mobilityMoves.map((move, index) => (
                <div className="set-card" key={index}>
                  <div className="set-grid gym-grid">
                    <input
                      placeholder="Movement"
                      value={move.name}
                      onChange={(e) => updateArrayItem("mobilityMoves", index, "name", e.target.value)}
                    />
                    <input
                      placeholder="Sets"
                      value={move.sets}
                      inputMode="numeric"
                      onChange={(e) =>
                        updateArrayItem("mobilityMoves", index, "sets", e.target.value.replace(/\D/g, ""))
                      }
                    />
                    <input
                      placeholder="Duration"
                      value={move.duration}
                      onChange={(e) => updateArrayItem("mobilityMoves", index, "duration", e.target.value)}
                    />
                  </div>

                  <input
                    className="wide-input"
                    placeholder="Movement notes"
                    value={move.notes}
                    onChange={(e) => updateArrayItem("mobilityMoves", index, "notes", e.target.value)}
                  />

                  <div className="set-footer">
                    <span>
                      {move.sets || 0} × {move.duration || "0s"}
                    </span>
                    <button onClick={() => removeArrayItem("mobilityMoves", index)}>Remove</button>
                  </div>
                </div>
              ))}
            </SessionBlock>
          )}

          {draft.type === "Race Prep" && (
            <SessionBlock
              title={`Race prep drills — total ${sessionDistance(draft)}m`}
              onAdd={() => addArrayItem("racePrepDrills", emptyRacePrepDrill)}
            >
              {draft.racePrepDrills.map((drill, index) => (
                <div className="set-card" key={index}>
                  <div className="set-grid">
                    <input
                      placeholder="Drill"
                      value={drill.name}
                      onChange={(e) => updateArrayItem("racePrepDrills", index, "name", e.target.value)}
                    />
                    <input
                      placeholder="Reps"
                      value={drill.reps}
                      inputMode="numeric"
                      onChange={(e) =>
                        updateArrayItem("racePrepDrills", index, "reps", e.target.value.replace(/\D/g, ""))
                      }
                    />
                    <input
                      placeholder="Distance"
                      value={drill.distance}
                      inputMode="numeric"
                      onChange={(e) =>
                        updateArrayItem("racePrepDrills", index, "distance", e.target.value.replace(/\D/g, ""))
                      }
                    />
                    <select
                      value={drill.unit}
                      onChange={(e) => updateArrayItem("racePrepDrills", index, "unit", e.target.value)}
                    >
                      <option>m</option>
                      <option>y</option>
                    </select>
                    <input
                      placeholder="Focus"
                      value={drill.focus}
                      onChange={(e) => updateArrayItem("racePrepDrills", index, "focus", e.target.value)}
                    />
                  </div>

                  <input
                    className="wide-input"
                    placeholder="Drill notes"
                    value={drill.notes}
                    onChange={(e) => updateArrayItem("racePrepDrills", index, "notes", e.target.value)}
                  />

                  <div className="set-footer">
                    <span>
                      {racePrepDistance(drill)}
                      {drill.unit}
                    </span>
                    <button onClick={() => removeArrayItem("racePrepDrills", index)}>Remove</button>
                  </div>
                </div>
              ))}
            </SessionBlock>
          )}

          <SessionBlock title="Summarise session" onAdd={null}>
            <div className="summary-grid">
              {[
                ["goal", "Main goal of the session"],
                ["good", "What felt good?"],
                ["hard", "What felt hard?"],
                ["keyNumbers", "Key times, weights or numbers"],
                ["change", "What would you change next time?"],
                ["rating", "Overall rating /10"],
              ].map(([key, label]) => (
                <input
                  key={key}
                  placeholder={label}
                  value={draft.summaryAnswers?.[key] || ""}
                  onChange={(e) =>
                    setDraft((old) => ({
                      ...old,
                      summaryAnswers: {
                        ...old.summaryAnswers,
                        [key]: e.target.value,
                      },
                    }))
                  }
                />
              ))}
            </div>

            <button className="subtle-action" onClick={generateSessionSummary}>
              Generate summary
            </button>

            <textarea
              value={draft.summary}
              onChange={(e) => updateDraft("summary", e.target.value)}
              placeholder="Session summary will appear here..."
            />
          </SessionBlock>

          <textarea
            className="notes-box"
            value={draft.notes}
            onChange={(e) => updateDraft("notes", e.target.value)}
            placeholder="Extra notes..."
          />

          <div className="editor-actions">
            <button className="clear-button" onClick={() => setIsAdding(false)}>
              Cancel
            </button>
            <button className="calculate-button" onClick={saveSession}>
              Save session
            </button>
          </div>
        </section>
      )}

      <section className="session-list">
        {filteredSessions.length === 0 ? (
          <div className="empty-state">No sessions yet. Tap + to add your first training session.</div>
        ) : (
          filteredSessions.map((session) => {
            const expanded = expandedId === session.id;
            const distance = sessionDistance(session);
            const autoTags = getAutoTags(session);

            return (
              <article className="session-card" key={session.id}>
                <button className="session-main" onClick={() => setExpandedId(expanded ? null : session.id)}>
                  <div>
                    <span>
                      {formatDate(session.date)} · {session.type}
                    </span>
                    <strong>{session.title || `${session.type} session`}</strong>
                    <small>
                      {distance ? `${distance}m · ` : ""}
                      RPE {session.rpe || "-"} · {session.feel}
                    </small>
                  </div>
                  <b>{expanded ? "−" : "+"}</b>
                </button>

                {expanded && (
                  <div className="session-expanded">
                    {autoTags.length > 0 && (
                      <div className="saved-tag-row">
                        {autoTags.map((tag) => (
                          <span className="tag-chip active" key={tag}>
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}

                    {session.summary && <p className="session-summary">{session.summary}</p>}
                    {session.notes && <p className="session-notes">{session.notes}</p>}

                    <div className="session-actions">
                      <button onClick={() => startEdit(session)}>Edit</button>
                      <button onClick={() => duplicateSession(session)}>Duplicate</button>
                      <button onClick={() => deleteSession(session.id)}>Delete</button>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>
    </main>
  );
}

function Field({ label, children }) {
  return (
    <div className="field">
      <label>
        <span className="dot" />
        {label}
      </label>
      {children}
    </div>
  );
}

function SessionBlock({ title, onAdd, children }) {
  return (
    <section className="optional-card session-block">
      <div className="session-block-title">
        <strong>{title}</strong>
        {onAdd && <button onClick={onAdd}>Add</button>}
      </div>
      {children}
    </section>
  );
}