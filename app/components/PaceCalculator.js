"use client";

import { useMemo, useState } from "react";

const STROKES = ["Fly", "Back", "Breast", "Free"];

const EVENTS = [
  { value: "50_free", label: "50 Free", unit: "m", distance: 50, stroke: "free" },
  { value: "100_free", label: "100 Free", unit: "m", distance: 100, stroke: "free" },
  { value: "200_free", label: "200 Free", unit: "m", distance: 200, stroke: "free" },
  { value: "400_free", label: "400 Free", unit: "m", distance: 400, stroke: "free" },
  { value: "800_free", label: "800 Free", unit: "m", distance: 800, stroke: "free" },
  { value: "1500_free", label: "1500 Free", unit: "m", distance: 1500, stroke: "free" },

  { value: "50_back", label: "50 Back", unit: "m", distance: 50, stroke: "back" },
  { value: "100_back", label: "100 Back", unit: "m", distance: 100, stroke: "back" },
  { value: "200_back", label: "200 Back", unit: "m", distance: 200, stroke: "back" },

  { value: "50_breast", label: "50 Breast", unit: "m", distance: 50, stroke: "breast" },
  { value: "100_breast", label: "100 Breast", unit: "m", distance: 100, stroke: "breast" },
  { value: "200_breast", label: "200 Breast", unit: "m", distance: 200, stroke: "breast" },

  { value: "50_fly", label: "50 Fly", unit: "m", distance: 50, stroke: "fly" },
  { value: "100_fly", label: "100 Fly", unit: "m", distance: 100, stroke: "fly" },
  { value: "200_fly", label: "200 Fly", unit: "m", distance: 200, stroke: "fly" },

  { value: "100_im", label: "100 IM", unit: "m", distance: 100, stroke: "im" },
  { value: "200_im", label: "200 IM", unit: "m", distance: 200, stroke: "im" },
  { value: "400_im", label: "400 IM", unit: "m", distance: 400, stroke: "im" },

  { value: "50y_free", label: "50 Free", unit: "y", distance: 50, stroke: "free" },
  { value: "100y_free", label: "100 Free", unit: "y", distance: 100, stroke: "free" },
  { value: "200y_free", label: "200 Free", unit: "y", distance: 200, stroke: "free" },
  { value: "500y_free", label: "500 Free", unit: "y", distance: 500, stroke: "free" },
  { value: "1000y_free", label: "1000 Free", unit: "y", distance: 1000, stroke: "free" },
  { value: "1650y_free", label: "1650 Free", unit: "y", distance: 1650, stroke: "free" },

  { value: "50y_back", label: "50 Back", unit: "y", distance: 50, stroke: "back" },
  { value: "100y_back", label: "100 Back", unit: "y", distance: 100, stroke: "back" },
  { value: "200y_back", label: "200 Back", unit: "y", distance: 200, stroke: "back" },

  { value: "50y_breast", label: "50 Breast", unit: "y", distance: 50, stroke: "breast" },
  { value: "100y_breast", label: "100 Breast", unit: "y", distance: 100, stroke: "breast" },
  { value: "200y_breast", label: "200 Breast", unit: "y", distance: 200, stroke: "breast" },

  { value: "50y_fly", label: "50 Fly", unit: "y", distance: 50, stroke: "fly" },
  { value: "100y_fly", label: "100 Fly", unit: "y", distance: 100, stroke: "fly" },
  { value: "200y_fly", label: "200 Fly", unit: "y", distance: 200, stroke: "fly" },

  { value: "100y_im", label: "100 IM", unit: "y", distance: 100, stroke: "im" },
  { value: "200y_im", label: "200 IM", unit: "y", distance: 200, stroke: "im" },
  { value: "400y_im", label: "400 IM", unit: "y", distance: 400, stroke: "im" },
];

function getEvent(key) {
  return EVENTS.find((event) => event.value === key) || EVENTS[1];
}

function eventsForCourse(course) {
  return EVENTS.filter((event) => (course === "SCY" ? event.unit === "y" : event.unit === "m"));
}

function isIM(eventKey) {
  return getEvent(eventKey).stroke === "im";
}

function parseTime(value) {
  if (!value) return NaN;
  const clean = String(value).trim().replace(",", ".");
  if (!clean) return NaN;

  if (clean.includes(":")) {
    const [m, s] = clean.split(":");
    return Number(m || 0) * 60 + Number(s || 0);
  }

  return Number(clean);
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds)) return "--.--";

  const sign = seconds < 0 ? "-" : "";
  const abs = Math.abs(seconds);
  const minutes = Math.floor(abs / 60);
  const rest = abs - minutes * 60;

  return `${sign}${minutes}:${rest.toFixed(2).padStart(5, "0")}`;
}

function autoFormatTime(raw) {
  const digits = String(raw).replace(/\D/g, "");
  if (!digits) return "";

  if (digits.length <= 2) return `0:00.${digits.padStart(2, "0")}`;
  if (digits.length === 3) return `0:0${digits[0]}.${digits.slice(1)}`;
  if (digits.length === 4) return `0:${digits.slice(0, 2)}.${digits.slice(2)}`;
  if (digits.length === 5) return `${Number(digits.slice(0, 1))}:${digits.slice(1, 3)}.${digits.slice(3)}`;

  return `${Number(digits.slice(0, -4))}:${digits.slice(-4, -2)}.${digits.slice(-2)}`;
}

function formatInputValue(value) {
  if (!value) return "";
  if (String(value).includes(":")) return value;
  return autoFormatTime(value);
}

function normalise(values, targetTotal) {
  const total = values.reduce((sum, value) => sum + value, 0);
  if (!total) return values;
  return values.map((value) => value * (targetTotal / total));
}

function getMainSplitDistance(event) {
  if (event.stroke === "im" && event.distance === 100) return 25;
  if ([500, 800, 1000, 1500, 1650].includes(event.distance)) return 100;
  return 50;
}

function splitCount(eventKey) {
  const event = getEvent(eventKey);
  return Math.ceil(event.distance / getMainSplitDistance(event));
}

function sectionDistance(eventKey) {
  return getEvent(eventKey).distance / 4;
}

function pacingCurve(count, style, distance) {
  if (count <= 1) return [1];

  return Array.from({ length: count }).map((_, index) => {
    const position = index / (count - 1);

    if (style === "aggressive") return 0.965 + position * 0.075;
    if (style === "controlled") return 0.985 + position * 0.03;
    if (style === "finish") return index === 0 ? 0.985 : 1.015 - position * 0.045;

    if (distance >= 400) return index === 0 ? 0.985 : 1.003;
    return index === 0 ? 0.975 : 1.01;
  });
}

function defaultStandardSplits(total, eventKey, style) {
  const event = getEvent(eventKey);
  const count = splitCount(eventKey);
  const curve = pacingCurve(count, style, event.distance);
  return normalise(curve, total);
}

function buildStandardSplits(total, eventKey, style, raceSplits = []) {
  const event = getEvent(eventKey);
  const count = splitCount(eventKey);
  const splitDistance = getMainSplitDistance(event);

  const parsed = Array.from({ length: count }).map((_, index) => parseTime(raceSplits[index]));
  const allValid = parsed.every((value) => Number.isFinite(value) && value > 0);

  const values = allValid ? normalise(parsed, total) : defaultStandardSplits(total, eventKey, style);

  return values.map((value, index) => ({
    label: `${(index + 1) * splitDistance}${event.unit}`,
    value,
  }));
}

function defaultIMRatios(style) {
  if (style === "aggressive") return { Fly: 0.23, Back: 0.245, Breast: 0.29, Free: 0.235 };
  if (style === "controlled") return { Fly: 0.24, Back: 0.247, Breast: 0.287, Free: 0.226 };
  if (style === "finish") return { Fly: 0.238, Back: 0.247, Breast: 0.287, Free: 0.228 };
  return { Fly: 0.235, Back: 0.247, Breast: 0.287, Free: 0.231 };
}

function cumulativeToSections(values) {
  return values.map((value, index) => (index === 0 ? value : value - values[index - 1]));
}

function buildIMSections(total, eventKey, style, strokePBs, sectionSplits, splitMode) {
  const ratios = defaultIMRatios(style);
  let sections = STROKES.map((stroke) => total * ratios[stroke]);

  const pbValues = STROKES.map((stroke) => parseTime(strokePBs[stroke]));
  const validPBs = pbValues.map((value) => Number.isFinite(value) && value > 0);

  if (validPBs.some(Boolean)) {
    const model = sections.map((fallback, index) => (validPBs[index] ? pbValues[index] : fallback));
    const normalisedModel = normalise(model, total);
    sections = sections.map((section, index) => section * 0.35 + normalisedModel[index] * 0.65);
  }

  let sectionValues = STROKES.map((stroke) => parseTime(sectionSplits[stroke]));
  const validSections = sectionValues.map((value) => Number.isFinite(value) && value > 0);

  if (validSections.some(Boolean)) {
    if (splitMode === "cumulative" && validSections.every(Boolean)) {
      sectionValues = cumulativeToSections(sectionValues);
    }

    const model = sections.map((fallback, index) => (validSections[index] ? sectionValues[index] : fallback));
    const normalisedModel = normalise(model, total);
    const trust = validSections.every(Boolean) ? 0.85 : 0.5;

    sections = sections.map((section, index) => section * (1 - trust) + normalisedModel[index] * trust);
  }

  return normalise(sections, total);
}

function detailSplitLabel(stroke, index, detailCount, event) {
  if (detailCount === 1) return `${stroke} 25${event.unit}`;
  return `${stroke} ${index === 0 ? "1st" : "2nd"} 50${event.unit}`;
}

function splitIMSection(stroke, sectionTotal, eventKey, style, detailSplits) {
  const dist = sectionDistance(eventKey);
  const event = getEvent(eventKey);
  const detailCount = dist === 25 ? 1 : dist / 50;

  const entered = Array.from({ length: detailCount }).map((_, index) => parseTime(detailSplits[stroke]?.[index]));
  const allValid = entered.every((value) => Number.isFinite(value) && value > 0);

  if (allValid) {
    return normalise(entered, sectionTotal).map((value, index) => ({
      label: detailSplitLabel(stroke, index, detailCount, event),
      value,
    }));
  }

  if (detailCount === 1) {
    return [{ label: detailSplitLabel(stroke, 0, detailCount, event), value: sectionTotal }];
  }

  let firstRatio = 0.49;
  if (stroke === "Fly" && style === "aggressive") firstRatio = 0.48;
  if (stroke === "Free" && style === "finish") firstRatio = 0.505;

  return [
    { label: detailSplitLabel(stroke, 0, detailCount, event), value: sectionTotal * firstRatio },
    { label: detailSplitLabel(stroke, 1, detailCount, event), value: sectionTotal * (1 - firstRatio) },
  ];
}

function buildIMModel(total, eventKey, style, strokePBs, sectionSplits, splitMode, detailSplits) {
  const sectionValues = buildIMSections(total, eventKey, style, strokePBs, sectionSplits, splitMode);
  const sections = Object.fromEntries(STROKES.map((stroke, index) => [stroke, sectionValues[index]]));

  const details = STROKES.flatMap((stroke) =>
    splitIMSection(stroke, sections[stroke], eventKey, style, detailSplits)
  );

  return { sections, details };
}

function countFilled(values) {
  if (Array.isArray(values)) return values.filter(Boolean).length;
  return Object.values(values || {}).filter((value) =>
    Array.isArray(value) ? value.some(Boolean) : Boolean(value)
  ).length;
}

function confidenceLabel(score) {
  if (score >= 5) return "Max accuracy";
  if (score >= 4) return "High accuracy";
  if (score >= 2) return "Good accuracy";
  return "Basic accuracy";
}

export default function PaceCalculator() {
  const [tab, setTab] = useState("pace");

  const [course, setCourse] = useState("SCM");
  const [gender, setGender] = useState("none");
  const [style, setStyle] = useState("balanced");

  const [paceEvent, setPaceEvent] = useState("100_free");
  const [targetEvent, setTargetEvent] = useState("100_free");

  const [pacePB, setPacePB] = useState("");
  const [targetPB, setTargetPB] = useState("");
  const [targetTime, setTargetTime] = useState("");

  const [paceSplits, setPaceSplits] = useState([]);
  const [pbRaceSplits, setPbRaceSplits] = useState([]);

  const [strokePBs, setStrokePBs] = useState({});
  const [sectionSplits, setSectionSplits] = useState({});
  const [detailSplits, setDetailSplits] = useState({});
  const [splitMode, setSplitMode] = useState("section");

  const [paceSubmitted, setPaceSubmitted] = useState(false);
  const [targetSubmitted, setTargetSubmitted] = useState(false);

  const availableEvents = useMemo(() => eventsForCourse(course), [course]);

  function resetResults() {
    setPaceSubmitted(false);
    setTargetSubmitted(false);
  }

  function handleCourseChange(newCourse) {
    const nextEvents = eventsForCourse(newCourse);
    setCourse(newCourse);
    setPaceEvent(nextEvents[0].value);
    setTargetEvent(nextEvents[0].value);
    resetResults();
  }

  function clearAllInputs() {
    setPacePB("");
    setTargetPB("");
    setTargetTime("");
    setPaceSplits([]);
    setPbRaceSplits([]);
    setStrokePBs({});
    setSectionSplits({});
    setDetailSplits({});
    resetResults();
  }

  function updateArray(setter, index, value) {
    setter((old) => {
      const next = [...old];
      next[index] = value;
      return next;
    });
    resetResults();
  }

  function blurArray(setter, index, value) {
    setter((old) => {
      const next = [...old];
      next[index] = formatInputValue(value);
      return next;
    });
  }

  function updateObj(setter, key, value) {
    setter((old) => ({ ...old, [key]: value }));
    resetResults();
  }

  function blurObj(setter, key, value) {
    setter((old) => ({ ...old, [key]: formatInputValue(value) }));
  }

  function updateDetail(stroke, index, value) {
    setDetailSplits((old) => {
      const next = { ...old };
      const strokeSplits = [...(next[stroke] || [])];
      strokeSplits[index] = value;
      next[stroke] = strokeSplits;
      return next;
    });
    resetResults();
  }

  function blurDetail(stroke, index, value) {
    setDetailSplits((old) => {
      const next = { ...old };
      const strokeSplits = [...(next[stroke] || [])];
      strokeSplits[index] = formatInputValue(value);
      next[stroke] = strokeSplits;
      return next;
    });
  }

  function calculatePace() {
    const pb = parseTime(pacePB);

    if (!Number.isFinite(pb) || pb <= 0) {
      return { error: "Enter a valid PB time, for example 1:02.50 or 10250." };
    }

    if (isIM(paceEvent)) {
      const im = buildIMModel(pb, paceEvent, style, strokePBs, sectionSplits, splitMode, detailSplits);

      const score =
        1 +
        (countFilled(strokePBs) ? 1 : 0) +
        (countFilled(sectionSplits) ? 1 : 0) +
        (countFilled(detailSplits) ? 2 : 0);

      return {
        mode: "im",
        gender,
        confidence: confidenceLabel(score),
        insight: "Built from your PB, pacing style, stroke strengths and any IM split data supplied.",
        ...im,
      };
    }

    const splits = buildStandardSplits(pb, paceEvent, style, paceSplits);
    const score = 1 + (countFilled(paceSplits) ? 2 : 0);

    return {
      mode: "standard",
      gender,
      confidence: confidenceLabel(score),
      insight: "These splits add up exactly to your PB.",
      splits,
    };
  }

  function calculateTarget() {
    const current = parseTime(targetPB);
    const target = parseTime(targetTime);

    if (!Number.isFinite(current) || !Number.isFinite(target) || current <= 0 || target <= 0) {
      return { error: "Enter both your current PB and your target time." };
    }

    if (target >= current) {
      return { error: "Target time should be faster than your current PB." };
    }

    const totalDrop = current - target;

    if (isIM(targetEvent)) {
      const currentModel = buildIMModel(
        current,
        targetEvent,
        style,
        strokePBs,
        sectionSplits,
        splitMode,
        detailSplits
      );

      const targetModel = buildIMModel(
        target,
        targetEvent,
        style,
        strokePBs,
        sectionSplits,
        splitMode,
        detailSplits
      );

      const score =
        1 +
        (countFilled(strokePBs) ? 1 : 0) +
        (countFilled(sectionSplits) ? 1 : 0) +
        (countFilled(detailSplits) ? 2 : 0);

      return {
        mode: "im-target",
        gender,
        confidence: confidenceLabel(score),
        insight: `You need to find ${totalDrop.toFixed(2)} seconds across the race.`,
        currentSections: currentModel.sections,
        sections: targetModel.sections,
        currentDetails: currentModel.details,
        details: targetModel.details,
      };
    }

    const currentSplits = buildStandardSplits(current, targetEvent, style, pbRaceSplits);
    const targetBuilt = buildStandardSplits(target, targetEvent, style, pbRaceSplits);

    const score = 1 + (countFilled(pbRaceSplits) ? 2 : 0);

    return {
      mode: "standard-target",
      gender,
      confidence: confidenceLabel(score),
      insight: `You need to find ${totalDrop.toFixed(2)} seconds across the race.`,
      currentSplits,
      splits: targetBuilt,
    };
  }

  const paceResult = paceSubmitted ? calculatePace() : null;
  const targetResult = targetSubmitted ? calculateTarget() : null;

  return (
    <main className="pace-app">
      <section className="pace-hero">
        <div className="eyebrow">⚡ Race pace engine</div>
        <h1>
          Calculate smarter.
          <br />
          Swim faster.
        </h1>
        <p>Turn PBs, race splits and target times into clean split targets you can actually train from.</p>
      </section>

      <section className="calculator-shell">
        <div className="tabs main-tabs">
          <button className={tab === "pace" ? "tab active" : "tab"} onClick={() => setTab("pace")}>
            Pace Calculator
          </button>
          <button className={tab === "target" ? "tab active" : "tab"} onClick={() => setTab("target")}>
            Target Builder
          </button>
        </div>

        <div className="tool-card">
          <div className="input-grid">
            <Field label="Course">
              <select value={course} onChange={(e) => handleCourseChange(e.target.value)}>
                <option value="SCM">SCM</option>
                <option value="LCM">LCM</option>
                <option value="SCY">SCY</option>
              </select>
            </Field>

            <Field label="Gender">
              <select
                value={gender}
                onChange={(e) => {
                  setGender(e.target.value);
                  resetResults();
                }}
              >
                <option value="none">Not set</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
              </select>
            </Field>
          </div>

          <PacingStyle style={style} setStyle={setStyle} resetResults={resetResults} />

          {tab === "pace" ? (
            <>
              <div className="tool-title">
                <h2>Pace Calculator</h2>
                <p>Enter your PB and build realistic race splits.</p>
              </div>

              <div className="input-grid">
                <Field label="Event">
                  <select
                    value={paceEvent}
                    onChange={(e) => {
                      setPaceEvent(e.target.value);
                      resetResults();
                    }}
                  >
                    {availableEvents.map((event) => (
                      <option key={event.value} value={event.value}>
                        {event.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="PB time">
                  <input
                    value={pacePB}
                    onChange={(e) => {
                      setPacePB(e.target.value);
                      resetResults();
                    }}
                    onBlur={(e) => setPacePB(formatInputValue(e.target.value))}
                    placeholder="0:00.00"
                    inputMode="numeric"
                  />
                </Field>
              </div>

              {isIM(paceEvent) ? (
                <IMInputs
                  eventKey={paceEvent}
                  strokePBs={strokePBs}
                  sectionSplits={sectionSplits}
                  detailSplits={detailSplits}
                  splitMode={splitMode}
                  setSplitMode={setSplitMode}
                  updateObj={updateObj}
                  blurObj={blurObj}
                  setStrokePBs={setStrokePBs}
                  setSectionSplits={setSectionSplits}
                  updateDetail={updateDetail}
                  blurDetail={blurDetail}
                />
              ) : (
                <StandardSplits
                  eventKey={paceEvent}
                  values={paceSplits}
                  mode="pace"
                  onChange={(i, v) => updateArray(setPaceSplits, i, v)}
                  onBlur={(i, v) => blurArray(setPaceSplits, i, v)}
                />
              )}

              <div className="button-row">
                <button className="calculate-button" onClick={() => setPaceSubmitted(true)}>
                  Calculate splits
                </button>

                <button className="clear-button" onClick={clearAllInputs}>
                  Clear
                </button>
              </div>

              <Results result={paceResult} />
            </>
          ) : (
            <>
              <div className="tool-title">
                <h2>Target Builder</h2>
                <p>Enter the time you want. It shows where the seconds need to come from.</p>
              </div>

              <div className="input-grid">
                <Field label="Event">
                  <select
                    value={targetEvent}
                    onChange={(e) => {
                      setTargetEvent(e.target.value);
                      resetResults();
                    }}
                  >
                    {availableEvents.map((event) => (
                      <option key={event.value} value={event.value}>
                        {event.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Current PB">
                  <input
                    value={targetPB}
                    onChange={(e) => {
                      setTargetPB(e.target.value);
                      resetResults();
                    }}
                    onBlur={(e) => setTargetPB(formatInputValue(e.target.value))}
                    placeholder="0:00.00"
                    inputMode="numeric"
                  />
                </Field>

                <Field label="Target time">
                  <input
                    value={targetTime}
                    onChange={(e) => {
                      setTargetTime(e.target.value);
                      resetResults();
                    }}
                    onBlur={(e) => setTargetTime(formatInputValue(e.target.value))}
                    placeholder="0:00.00"
                    inputMode="numeric"
                  />
                </Field>
              </div>

              {isIM(targetEvent) ? (
                <IMInputs
                  eventKey={targetEvent}
                  strokePBs={strokePBs}
                  sectionSplits={sectionSplits}
                  detailSplits={detailSplits}
                  splitMode={splitMode}
                  setSplitMode={setSplitMode}
                  updateObj={updateObj}
                  blurObj={blurObj}
                  setStrokePBs={setStrokePBs}
                  setSectionSplits={setSectionSplits}
                  updateDetail={updateDetail}
                  blurDetail={blurDetail}
                />
              ) : (
                <StandardSplits
                  eventKey={targetEvent}
                  values={pbRaceSplits}
                  mode="target"
                  onChange={(i, v) => updateArray(setPbRaceSplits, i, v)}
                  onBlur={(i, v) => blurArray(setPbRaceSplits, i, v)}
                />
              )}

              <div className="button-row">
                <button className="calculate-button" onClick={() => setTargetSubmitted(true)}>
                  Build target pace
                </button>

                <button className="clear-button" onClick={clearAllInputs}>
                  Clear
                </button>
              </div>

              <Results result={targetResult} />
            </>
          )}
        </div>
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

function PacingStyle({ style, setStyle, resetResults }) {
  const styles = [
    ["balanced", "⚖️", "Balanced", "Best default"],
    ["aggressive", "⚡", "Aggressive", "Fast opening speed"],
    ["controlled", "🧊", "Controlled", "Cleaner middle"],
    ["finish", "🔥", "Strong finish", "Back-end focused"],
  ];

  return (
    <details className="optional-card" open>
      <summary>🎯 Pacing style</summary>

      <div className="pace-style-grid">
        {styles.map(([value, icon, title, subtitle]) => (
          <button
            key={value}
            type="button"
            className={style === value ? "pace-style-card active" : "pace-style-card"}
            onClick={() => {
              setStyle(value);
              resetResults();
            }}
          >
            <span className="pace-style-icon">{icon}</span>
            <span>
              <strong>{title}</strong>
              <small>{subtitle}</small>
            </span>
          </button>
        ))}
      </div>
    </details>
  );
}

function StandardSplits({ eventKey, values, mode, onChange, onBlur }) {
  const event = getEvent(eventKey);
  const count = splitCount(eventKey);
  const splitDistance = getMainSplitDistance(event);

  return (
    <details className="optional-card">
      <summary>{mode === "target" ? "📊 Current PB race splits optional" : "📊 Race splits optional"}</summary>
      <p className="option-caption">
        {mode === "target"
          ? "Add your actual current PB race splits. These are used as the pattern for where your target time should come from."
          : "Add your actual race splits if you know them. If you leave this blank, the app uses a pacing curve."}
      </p>

      <div className="split-grid">
        {Array.from({ length: count }).map((_, index) => (
          <div className="mini-field" key={index}>
            <span>
              {(index + 1) * splitDistance}
              {event.unit}
            </span>
            <input
              value={values[index] || ""}
              onChange={(e) => onChange(index, e.target.value)}
              onBlur={(e) => onBlur(index, e.target.value)}
              placeholder="0:31.20"
              inputMode="numeric"
            />
          </div>
        ))}
      </div>
    </details>
  );
}

function IMInputs({
  eventKey,
  strokePBs,
  sectionSplits,
  detailSplits,
  splitMode,
  setSplitMode,
  updateObj,
  blurObj,
  setStrokePBs,
  setSectionSplits,
  updateDetail,
  blurDetail,
}) {
  const event = getEvent(eventKey);
  const dist = sectionDistance(eventKey);
  const detailCount = dist === 25 ? 1 : dist / 50;

  return (
    <div className="im-options">
      <details className="optional-card">
        <summary>⚡ Stroke PBs optional</summary>

        <div className="split-grid">
          {STROKES.map((stroke) => (
            <div className="mini-field" key={stroke}>
              <span>{stroke} PB</span>
              <input
                value={strokePBs[stroke] || ""}
                onChange={(e) => updateObj(setStrokePBs, stroke, e.target.value)}
                onBlur={(e) => blurObj(setStrokePBs, stroke, e.target.value)}
                placeholder="0:31.20"
                inputMode="numeric"
              />
            </div>
          ))}
        </div>
      </details>

      <details className="optional-card">
        <summary>📊 IM section splits optional</summary>

        <div className="tabs sub-tabs">
          <button className={splitMode === "section" ? "tab active" : "tab"} onClick={() => setSplitMode("section")}>
            Section
          </button>
          <button
            className={splitMode === "cumulative" ? "tab active" : "tab"}
            onClick={() => setSplitMode("cumulative")}
          >
            Cumulative
          </button>
        </div>

        <div className="split-grid">
          {STROKES.map((stroke) => (
            <div className="mini-field" key={stroke}>
              <span>
                {stroke} {dist}
                {event.unit}
              </span>
              <input
                value={sectionSplits[stroke] || ""}
                onChange={(e) => updateObj(setSectionSplits, stroke, e.target.value)}
                onBlur={(e) => blurObj(setSectionSplits, stroke, e.target.value)}
                placeholder="1:04.20"
                inputMode="numeric"
              />
            </div>
          ))}
        </div>
      </details>

      {detailCount > 1 && (
        <details className="optional-card">
          <summary>🔍 Detailed 50 splits advanced</summary>
          <p className="option-caption">
            Enter individual 50 splits only, not cumulative 100 times.
          </p>

          <div className="split-grid">
            {STROKES.flatMap((stroke) =>
              Array.from({ length: detailCount }).map((_, index) => (
                <div className="mini-field" key={`${stroke}-${index}`}>
                  <span>{detailSplitLabel(stroke, index, detailCount, event)}</span>
                  <input
                    value={detailSplits[stroke]?.[index] || ""}
                    onChange={(e) => updateDetail(stroke, index, e.target.value)}
                    onBlur={(e) => blurDetail(stroke, index, e.target.value)}
                    placeholder="0:31.20"
                    inputMode="numeric"
                  />
                </div>
              ))
            )}
          </div>
        </details>
      )}
    </div>
  );
}

function Results({ result }) {
  if (!result) {
    return <div className="empty-state">Enter your data, then calculate to generate split targets.</div>;
  }

  if (result.error) {
    return <div className="error-box">{result.error}</div>;
  }

  return (
    <div className="results">
      <div className="insight-card">
        <strong>{result.confidence}</strong>
        <span>{result.insight}</span>
      </div>

      {result.sections &&
        STROKES.map((stroke) => {
          const find =
            result.currentSections && result.sections
              ? result.currentSections[stroke] - result.sections[stroke]
              : null;

          return (
            <div className="result-row" key={stroke}>
              <div>
                <span>{stroke.toUpperCase()} SECTION</span>
                <strong>{find !== null ? `Find ${find.toFixed(2)}s` : "Section target"}</strong>
              </div>
              <b>{formatTime(result.sections[stroke])}</b>
            </div>
          );
        })}

      {(result.details || result.splits || []).map((split, index) => {
        const current = result.currentDetails?.[index] || result.currentSplits?.[index];
        const find = current ? current.value - split.value : null;

        return (
          <div className="result-row" key={index}>
            <div>
              <span>{split.label}</span>
              <strong>{find !== null ? `Find ${find.toFixed(2)}s` : "Target split"}</strong>
            </div>
            <b>{formatTime(split.value)}</b>
          </div>
        );
      })}
    </div>
  );
}