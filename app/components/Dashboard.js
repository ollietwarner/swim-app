"use client";

import { useEffect, useMemo, useState } from "react";

const DASHBOARD_GOALS_KEY = "swim-app-dashboard-goals-v2";

const EVENTS = [
  "50 Free", "100 Free", "200 Free", "400 Free", "800 Free", "1500 Free",
  "50 Back", "100 Back", "200 Back",
  "50 Breast", "100 Breast", "200 Breast",
  "50 Fly", "100 Fly", "200 Fly",
  "100 IM", "200 IM", "400 IM",
];

const COURSES = ["SCM", "LCM", "SCY"];

const DEFAULT_GOALS = {
  weeklyDistance: 8000,
  weeklySessions: 5,
  targetRpe: 7,
  goalEvents: [
    {
      id: "goal-1",
      event: "200 Breast",
      course: "SCM",
      targetTime: "",
      targetDate: "",
      priority: "Primary",
    },
  ],
};

const EVENT_FOCUS_TEXTS = {
  "50 Free": [
    "Your 50 Free needs pure speed, starts and clean breakout distance. Prioritise explosive 15s and 25s with full rest.",
    "Quality beats volume here. Keep the reps sharp and avoid turning sprint work into tired swimming.",
    "The biggest wins come from start, breakout and holding water at top speed.",
  ],
  "100 Free": [
    "100 Free needs speed endurance. Train fast 25s and 50s where the second half does not fall apart.",
    "Controlled aggression is the aim: fast first 50, but enough rhythm to finish.",
    "Race pace and lactate sets matter more than just adding volume.",
  ],
  "200 Free": [
    "200 Free needs race pace, threshold strength and pacing discipline.",
    "Build repeatable 50s and 100s at 200 pace without technical collapse.",
    "The third 50 is where the race bites. Train that section properly.",
  ],
  "400 Free": [
    "400 Free needs aerobic power and threshold control.",
    "Prioritise repeatable pace through 100s and 200s.",
    "You need controlled-hard work, not random sprinting.",
  ],
  "800 Free": [
    "800 Free needs efficiency, aerobic base and threshold consistency.",
    "Build rhythm and stroke economy under fatigue.",
    "Longer aerobic and threshold sets matter most.",
  ],
  "1500 Free": [
    "1500 Free needs patience, rhythm and a strong aerobic base.",
    "Volume needs to be useful, not messy.",
    "Focus on sustainable splits and relaxed breathing.",
  ],
  "50 Back": [
    "50 Back needs start speed, underwater quality and a sharp breakout.",
    "Prioritise 15s and 25s with full rest.",
    "Keep the stroke rate high without slipping water.",
  ],
  "100 Back": [
    "100 Back needs speed endurance and rotation under fatigue.",
    "Train the second 50 so your tempo stays controlled.",
    "Underwater consistency matters every length.",
  ],
  "200 Back": [
    "200 Back needs threshold strength and patient pacing.",
    "Keep rotation and catch together late in the race.",
    "Back-half control is the priority.",
  ],
  "50 Breast": [
    "50 Breast needs explosive pullouts, timing and power.",
    "Start, pullout and first strokes are massive.",
    "Keep breaststroke sharp rather than slow and grindy.",
  ],
  "100 Breast": [
    "100 Breast needs power, pullout consistency and second-50 rhythm.",
    "Hold distance per stroke when the legs get heavy.",
    "Race-pace 50s are key.",
  ],
  "200 Breast": [
    "200 Breast needs controlled pain, timing and threshold strength.",
    "Do not rush the stroke when tired.",
    "Repeatable 50s and 100s at 200 pace matter most.",
  ],
  "50 Fly": [
    "50 Fly needs explosive speed and clean timing.",
    "Short, powerful reps are better than ugly volume.",
    "Focus on breakout, body line and fast hands.",
  ],
  "100 Fly": [
    "100 Fly needs speed endurance and rhythm control.",
    "Train the second 50 without timing collapse.",
    "Keep the stroke connected under lactate.",
  ],
  "200 Fly": [
    "200 Fly needs rhythm, aerobic strength and threshold tolerance.",
    "Avoid messy fly volume.",
    "Use broken sets and controlled race-pace repeats.",
  ],
  "100 IM": [
    "100 IM needs transitions, speed and sharp stroke changes.",
    "Train short race-pace pieces and fast transitions.",
    "Every stroke matters because there is no time to settle.",
  ],
  "200 IM": [
    "200 IM needs stroke balance and smart pacing.",
    "Breaststroke and free usually decide the result.",
    "Train transitions and your weakest stroke.",
  ],
  "400 IM": [
    "400 IM needs aerobic base and balance across all strokes.",
    "Weak strokes get exposed quickly.",
    "Breast/free durability is especially important.",
  ],
};

export default function Dashboard({
  setMode,
  trainingLogs = [],
  raceLogs = [],
}) {
  const [mounted, setMounted] = useState(false);
  const [goals, setGoals] = useState(DEFAULT_GOALS);
  const [editingGoals, setEditingGoals] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const sessions = Array.isArray(trainingLogs) ? trainingLogs : [];
  const races = Array.isArray(raceLogs) ? raceLogs : [];

  useEffect(() => {
    try {
      const savedGoals = localStorage.getItem(DASHBOARD_GOALS_KEY);
      if (savedGoals) setGoals(JSON.parse(savedGoals));
      setRefreshKey(Date.now());
      setMounted(true);
    } catch {
      setMounted(true);
    }
  }, []);

  useEffect(() => {
    if (mounted) {
      localStorage.setItem(DASHBOARD_GOALS_KEY, JSON.stringify(goals));
    }
  }, [goals, mounted]);

  const stats = useMemo(() => {
    const weekStart = getWeekStart();

    const weekSessions = sessions.filter((session) => {
      const date = new Date(`${getDate(session)}T12:00:00`);
      return date >= weekStart;
    });

    const distance = weekSessions.reduce(
      (sum, session) => sum + sessionDistance(session),
      0
    );

    const rpeValues = weekSessions
      .map((session) => Number(session.rpe))
      .filter((value) => Number.isFinite(value) && value > 0);

    const avgRpe =
      rpeValues.length > 0
        ? rpeValues.reduce((sum, value) => sum + value, 0) / rpeValues.length
        : 0;

    return {
      sessions: weekSessions.length,
      distance,
      avgRpe,
    };
  }, [sessions]);

  const focus = useMemo(
    () => analyseTraining(sessions, goals, refreshKey),
    [sessions, goals, refreshKey]
  );

  const weeklyGraph = useMemo(() => buildWeeklyGraph(sessions), [sessions]);
  const maxGraph = Math.max(...weeklyGraph.map((week) => week.distance), 1);

  const latestRace = races[0] || null;
  const pbBoard = buildPBBoard(races);
  const bestPB = pbBoard[0] || null;

  function updateGoal(key, value) {
    setGoals((old) => ({ ...old, [key]: value }));
  }

  function updateGoalEvent(id, key, value) {
    setGoals((old) => ({
      ...old,
      goalEvents: old.goalEvents.map((goal) =>
        goal.id === id ? { ...goal, [key]: value } : goal
      ),
    }));
  }

  function addGoalEvent() {
    haptic();
    setGoals((old) => ({
      ...old,
      goalEvents: [
        ...old.goalEvents,
        {
          id: `${Date.now()}`,
          event: "100 Free",
          course: "SCM",
          targetTime: "",
          targetDate: "",
          priority: "Secondary",
        },
      ],
    }));
  }

  function removeGoalEvent(id) {
    haptic();
    setGoals((old) => ({
      ...old,
      goalEvents: old.goalEvents.filter((goal) => goal.id !== id),
    }));
  }

  if (!mounted) {
    return (
      <main className="container">
        <section className="week-card">
          <p className="section-label">Loading dashboard...</p>
        </section>
      </main>
    );
  }

  return (
    <main className="container">
      <section className="hero">
        <p className="greeting">{getGreeting()}, Ollie 👋</p>
        <h1 className="hero-title">
          Train with a <span>race plan.</span>
        </h1>
      </section>

      <section className="week-card">
        <div className="section-row">
          <p className="section-label">This week</p>

          <button
            className="text-button"
            onClick={() => {
              haptic();
              setEditingGoals((old) => !old);
              setRefreshKey(Date.now());
            }}
          >
            {editingGoals ? "Done" : "Edit goals"}
          </button>
        </div>

        <div className="stats-row">
          <GoalStat
            title="Sessions"
            value={stats.sessions}
            target={goals.weeklySessions}
            suffix=""
          />

          <GoalStat
            title="Distance"
            value={stats.distance}
            target={goals.weeklyDistance}
            suffix="m"
          />

          <GoalStat
            title="Avg effort"
            value={stats.avgRpe ? stats.avgRpe.toFixed(1) : "-"}
            target={goals.targetRpe}
            suffix=""
          />
        </div>

        {editingGoals && (
          <div className="goal-editor">
            <div className="input-grid">
              <Field label="Weekly distance">
                <input
                  value={goals.weeklyDistance}
                  inputMode="numeric"
                  onChange={(e) =>
                    updateGoal(
                      "weeklyDistance",
                      e.target.value.replace(/\D/g, "")
                    )
                  }
                />
              </Field>

              <Field label="Weekly sessions">
                <input
                  value={goals.weeklySessions}
                  inputMode="numeric"
                  onChange={(e) =>
                    updateGoal(
                      "weeklySessions",
                      e.target.value.replace(/\D/g, "")
                    )
                  }
                />
              </Field>

              <Field label="Target RPE">
                <input
                  value={goals.targetRpe}
                  inputMode="decimal"
                  onChange={(e) =>
                    updateGoal(
                      "targetRpe",
                      e.target.value.replace(/[^0-9.]/g, "")
                    )
                  }
                />
              </Field>
            </div>

            <div className="goal-events-editor">
              <div className="session-block-title">
                <strong>Goal events</strong>
                <button onClick={addGoalEvent}>Add event</button>
              </div>

              {goals.goalEvents.map((goal) => (
                <div className="goal-event-card" key={goal.id}>
                  <div className="input-grid">
                    <Field label="Event">
                      <select
                        value={goal.event}
                        onChange={(e) =>
                          updateGoalEvent(goal.id, "event", e.target.value)
                        }
                      >
                        {EVENTS.map((event) => (
                          <option key={event}>{event}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Course">
                      <select
                        value={goal.course}
                        onChange={(e) =>
                          updateGoalEvent(goal.id, "course", e.target.value)
                        }
                      >
                        {COURSES.map((course) => (
                          <option key={course}>{course}</option>
                        ))}
                      </select>
                    </Field>

                    <Field label="Target time">
                      <input
                        value={goal.targetTime}
                        onChange={(e) =>
                          updateGoalEvent(goal.id, "targetTime", e.target.value)
                        }
                        onBlur={(e) =>
                          updateGoalEvent(
                            goal.id,
                            "targetTime",
                            formatInputValue(e.target.value)
                          )
                        }
                        placeholder="0:00.00"
                        inputMode="numeric"
                      />
                    </Field>

                    <Field label="Target date">
                      <input
                        type="date"
                        value={goal.targetDate}
                        onChange={(e) =>
                          updateGoalEvent(goal.id, "targetDate", e.target.value)
                        }
                      />
                    </Field>
                  </div>

                  {goals.goalEvents.length > 1 && (
                    <button
                      className="remove-goal-button"
                      onClick={() => removeGoalEvent(goal.id)}
                    >
                      Remove event
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="focus-card smart-focus-card">
        <div>
          <div className="section-row mini">
            <p className="section-label">Current focus</p>
            <span className="priority-pill">{focus.label}</span>
          </div>

          <h2>{focus.title}</h2>
          <p>{focus.body}</p>

          {focus.warning && <p className="focus-warning">{focus.warning}</p>}
        </div>

        <div className="focus-orb" />
      </section>

      <section className="focus-card smart-focus-card">
        <div>
          <div className="section-row mini">
            <p className="section-label">Race intelligence</p>
            <span className="priority-pill">
              {races.length ? `${races.length} races` : "No races"}
            </span>
          </div>

          <h2>
            {latestRace
              ? `${latestRace.event} · ${latestRace.finalTime}`
              : "Log your first race"}
          </h2>

          <p>
            {bestPB
              ? `Best PB logged: ${bestPB.event} in ${formatSeconds(
                  bestPB.seconds
                )}.`
              : "Add race times and splits to unlock PB tracking and split analysis."}
          </p>
        </div>

        <button className="text-button" onClick={() => setMode("Graphs")}>
          Analyse
        </button>
      </section>

      <section className="quick-actions">
        <p className="section-label">Quick actions</p>

        <div className="action-grid">
          <button
            className="action-card calculator"
            onClick={() => setMode("Pace Calculator")}
          >
            <span className="action-icon" />
            Pace Calculator
          </button>

          <button
            className="action-card training"
            onClick={() => setMode("Training Log")}
          >
            <span className="action-icon" />
            Log Training
          </button>

          <button
            className="action-card race add-race"
            onClick={() => setMode("Race Log")}
          >
            <span className="action-icon" />
            Add Race
          </button>
        </div>
      </section>

      <section className="dashboard-mini-graph">
        <div className="section-row">
          <p className="section-label">Distance trend</p>

          <button className="text-button" onClick={() => setMode("Graphs")}>
            View graphs
          </button>
        </div>

        <div className="mini-bars">
          {weeklyGraph.map((week) => (
            <div className="mini-bar-wrap" key={week.label}>
              <div className="mini-bar-track">
                <span
                  style={{
                    height: `${Math.max(
                      8,
                      (week.distance / maxGraph) * 100
                    )}%`,
                  }}
                />
              </div>

              <small>{week.label}</small>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}

function GoalStat({ title, value, target, suffix }) {
  const numericValue = number(value);
  const numericTarget = number(target);
  const percent = progressPercent(numericValue, numericTarget);

  return (
    <div className="stat-card goal-stat">
      <p className="card-title">{title}</p>

      <p className="card-value">
        {value}
        {suffix}
      </p>

      <p className="card-sub">
        Goal {target}
        {suffix}
      </p>

      <div className="goal-progress">
        <span style={{ width: `${percent}%` }} />
      </div>
    </div>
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

function haptic(ms = 8) {
  if (typeof window !== "undefined" && navigator.vibrate) navigator.vibrate(ms);
}

function number(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function getDate(session) {
  return session.date || session.sessionDate || session.createdAt || "";
}

function getDistance(session) {
  return Number(session.distance || session.distanceMeters || session.meters || 0);
}

function setDistance(set) {
  return number(set.reps) * number(set.distance);
}

function racePrepDistance(drill) {
  return number(drill.reps) * number(drill.distance);
}

function sessionDistance(session) {
  if (getDistance(session)) return getDistance(session);

  if (session.type === "Swim") {
    return (session.swimSets || []).reduce(
      (sum, set) => sum + setDistance(set),
      0
    );
  }

  if (session.type === "Race Prep") {
    return (session.racePrepDrills || []).reduce(
      (sum, drill) => sum + racePrepDistance(drill),
      0
    );
  }

  return 0;
}

function getWeekStart(date = new Date()) {
  const d = new Date(date);
  const day = d.getDay() || 7;
  d.setDate(d.getDate() - day + 1);
  d.setHours(0, 0, 0, 0);
  return d;
}

function buildWeeklyGraph(sessions) {
  const weeks = [];

  for (let i = 5; i >= 0; i--) {
    const start = getWeekStart(new Date());
    start.setDate(start.getDate() - i * 7);

    const end = new Date(start);
    end.setDate(end.getDate() + 7);

    const distance = sessions.reduce((sum, session) => {
      const rawDate = getDate(session);
      const date = rawDate ? new Date(`${rawDate}T12:00:00`) : new Date("");

      if (date >= start && date < end) return sum + sessionDistance(session);
      return sum;
    }, 0);

    weeks.push({
      label: `${start.getDate()}/${start.getMonth() + 1}`,
      distance,
    });
  }

  return weeks;
}

function progressPercent(current, target) {
  if (!target) return 0;
  return Math.min(100, Math.round((current / target) * 100));
}

function getStrokeFromEvent(eventName = "") {
  const lower = eventName.toLowerCase();
  if (lower.includes("breast")) return "Breast";
  if (lower.includes("back")) return "Back";
  if (lower.includes("fly")) return "Fly";
  if (lower.includes("free")) return "Free";
  if (lower.includes("im")) return "IM";
  return "Free";
}

function eventNeeds(eventName = "") {
  const distance = Number(eventName.match(/\d+/)?.[0] || 100);
  const stroke = getStrokeFromEvent(eventName);

  if (stroke === "IM") return ["IM", "Technique", "Threshold", "Aerobic", "Race Pace"];
  if (distance === 50) return ["Sprint", "Lactate", "Technique"];
  if (distance === 100) return ["Race Pace", "Sprint", "Lactate", "Technique"];
  if (distance === 200) return ["Race Pace", "Threshold", "Technique", "Lactate"];
  if (distance === 400) return ["Threshold", "VO2", "Aerobic", "Technique"];
  if (distance >= 800) return ["Aerobic", "Threshold", "Technique"];
  return ["Race Pace", "Threshold", "Technique"];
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

function classifySwimSet(set, sessionRpe) {
  const reps = number(set.reps);
  const distance = number(set.distance);
  const total = reps * distance;
  const pace = set.pace || "Easy";
  const stroke = set.stroke || "Free";

  const hasRpe =
    sessionRpe !== "" && sessionRpe !== null && sessionRpe !== undefined;
  const rpe = hasRpe ? number(sessionRpe) : null;

  const sendOffSeconds = parseSendOff(set.sendOff);
  const sendOffPer50 =
    sendOffSeconds && distance ? sendOffSeconds / (distance / 50) : 0;

  if (!reps || !distance) return "Mixed";
  if (stroke === "IM") return "IM";
  if (["Drill", "Kick", "Pull"].includes(stroke)) return "Technique";

  const highRpe = rpe !== null && rpe >= 8;
  const lowRpe = rpe !== null && rpe <= 3;

  if (pace === "Easy") {
    if (lowRpe) return "Recovery";
    if (total >= 1200) return "Aerobic";
    return "Recovery";
  }

  if (pace === "50 pace") return distance <= 50 ? "Sprint" : "Lactate";
  if (pace === "100 pace") return highRpe ? "Lactate" : "Race Pace";
  if (pace === "200 pace") return total >= 900 ? "Threshold" : "Race Pace";
  if (pace === "400 pace") return highRpe ? "VO2" : "Threshold";
  if (pace === "800 pace") return "Threshold";
  if (pace === "1500 pace") return "Aerobic";

  return sendOffPer50 > 0 ? "Threshold" : "Mixed";
}

function pickChangingText(eventName, refreshKey) {
  const options = EVENT_FOCUS_TEXTS[eventName] || [
    "Set a clear goal event and keep logging sessions. The dashboard will become more specific as data builds.",
    "Your focus becomes smarter once training can be compared against your target race.",
    "Keep building consistent data. The app will start spotting patterns.",
  ];

  const index = Math.abs(Math.floor(refreshKey / 1000)) % options.length;
  return options[index];
}

function analyseTraining(sessions, goals, refreshKey) {
  const recent = sessions.slice(0, 8);
  const zoneMeters = {};
  const strokeMeters = {};
  let totalMeters = 0;
  let rpeTotal = 0;
  let rpeCount = 0;

  recent.forEach((session) => {
    if (session.rpe) {
      rpeTotal += number(session.rpe);
      rpeCount += 1;
    }

    if (session.type === "Swim" && session.swimSets?.length) {
      session.swimSets.forEach((set) => {
        const meters = setDistance(set);
        if (!meters) return;

        const zone = classifySwimSet(set, session.rpe);
        const stroke = set.stroke || "Free";

        zoneMeters[zone] = (zoneMeters[zone] || 0) + meters;
        strokeMeters[stroke] = (strokeMeters[stroke] || 0) + meters;
        totalMeters += meters;
      });
    } else {
      const meters = sessionDistance(session);
      const stroke = session.stroke || session.mainStroke || session.type || "Free";
      const zone = session.zone || session.pace || "Mixed";

      zoneMeters[zone] = (zoneMeters[zone] || 0) + meters;
      strokeMeters[stroke] = (strokeMeters[stroke] || 0) + meters;
      totalMeters += meters;
    }
  });

  const primaryGoal = goals.goalEvents?.[0];

  if (!primaryGoal) {
    return {
      label: "No goal event",
      title: "Choose a race focus",
      body: "Set a goal event so the dashboard can judge whether your training matches your race.",
      warning: "",
    };
  }

  const goalEvent = primaryGoal.event;
  const targetStroke = getStrokeFromEvent(goalEvent);
  const needs = eventNeeds(goalEvent);

  if (!totalMeters) {
    return {
      label: goalEvent,
      title: `${goalEvent} focus`,
      body: pickChangingText(goalEvent, refreshKey),
      warning:
        "Log a few swim sessions and this will start showing strengths, gaps and event-specific advice.",
    };
  }

  const dominantZone =
    Object.entries(zoneMeters).sort((a, b) => b[1] - a[1])[0]?.[0] || "Mixed";

  const missingNeeds = needs.filter(
    (zone) => !zoneMeters[zone] || zoneMeters[zone] < totalMeters * 0.08
  );

  const targetStrokeMeters = strokeMeters[targetStroke] || 0;
  const strokeSpecificity =
    targetStroke === "IM" ? 1 : totalMeters ? targetStrokeMeters / totalMeters : 0;

  const avgRpe = rpeCount ? rpeTotal / rpeCount : 0;

  let warning = "";

  if (missingNeeds.length > 0) {
    warning = `Training gap: add more ${missingNeeds
      .slice(0, 2)
      .join(" and ")
      .toLowerCase()} work for ${goalEvent}.`;
  } else if (strokeSpecificity < 0.25) {
    warning = `Stroke specificity is low: only ${Math.round(
      strokeSpecificity * 100
    )}% of recent swim volume is ${targetStroke}.`;
  } else if (avgRpe >= 8) {
    warning =
      "Average effort is high. Keep one lower-intensity session in the week so the hard work actually lands.";
  } else {
    warning = `Strength: recent training has a useful ${dominantZone.toLowerCase()} base for this event.`;
  }

  return {
    label: goalEvent,
    title: `${goalEvent} focus`,
    body: pickChangingText(goalEvent, refreshKey),
    warning,
  };
}

function buildPBBoard(races) {
  const pbs = {};

  races.forEach((race) => {
    const event = race.event || "Unknown event";
    const seconds = Number(race.finalSeconds || parseTimeToSeconds(race.finalTime));

    if (!seconds) return;

    if (!pbs[event] || seconds < pbs[event].seconds) {
      pbs[event] = {
        event,
        seconds,
        date: race.date,
        course: race.course,
        meet: race.meet,
      };
    }
  });

  return Object.values(pbs).sort((a, b) => a.seconds - b.seconds);
}

function parseTimeToSeconds(value) {
  if (!value) return 0;
  if (typeof value === "number") return value;

  const text = String(value).trim();
  if (!text.includes(":")) return Number(text) || 0;

  const parts = text.split(":").map(Number);

  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];

  return 0;
}

function formatSeconds(seconds) {
  if (!seconds && seconds !== 0) return "--";

  const mins = Math.floor(seconds / 60);
  const secs = Math.round((seconds % 60) * 100) / 100;

  if (mins <= 0) return secs.toFixed(2);

  return `${mins}:${String(secs.toFixed(2)).padStart(5, "0")}`;
}

function autoFormatTime(raw) {
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length <= 2) return `0:00.${digits.padStart(2, "0")}`;
  if (digits.length === 3) return `0:0${digits[0]}.${digits.slice(1)}`;
  if (digits.length === 4) return `0:${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length === 5)
    return `${Number(digits.slice(0, 1))}:${digits.slice(1, 3)}.${digits.slice(3)}`;
  return `${Number(digits.slice(0, -4))}:${digits.slice(-4, -2)}.${digits.slice(-2)}`;
}

function formatInputValue(value) {
  if (!value) return "";
  if (String(value).includes(":")) return value;
  return autoFormatTime(value);
}