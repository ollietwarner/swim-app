"use client";

import React from "react";
import "./graphs.css";

export default function Graphs({ trainingLogs = [], raceLogs = [] }) {
  const training = Array.isArray(trainingLogs) ? trainingLogs : [];
  const races = Array.isArray(raceLogs) ? raceLogs : [];

  const totalDistance = training.reduce((sum, s) => sum + getDistance(s), 0);
  const totalSessions = training.length;
  const averageDistance = totalSessions ? Math.round(totalDistance / totalSessions) : 0;

  const timedTraining = training.filter((s) => getDistance(s) > 0 && getMinutes(s) > 0);
  const weightedPace = calculateWeightedAveragePace(timedTraining);
  const bestTrainingPace = calculateBestPace(timedTraining.filter((s) => getDistance(s) >= 400));

  const pbBoard = buildPBBoard(races);
  const latestRace = races[0] || null;
  const latestRacePB = latestRace ? pbBoard.find((pb) => pb.event === latestRace.event) : null;

  const latestRaceGap =
    latestRace && latestRacePB
      ? Number(latestRace.finalSeconds || parseTimeToSeconds(latestRace.finalTime)) - latestRacePB.seconds
      : 0;

  const latestSplits = latestRace
    ? getRaceSplits(latestRace)
    : [];

  const splitAnalysis = latestSplits.length >= 2 ? analyseSplits(latestSplits) : null;

  const raceScore = latestRace
    ? calculateRaceScore(latestRace, latestRacePB, splitAnalysis)
    : 0;

  const recentTraining = training.slice(-8);
  const maxRecentDistance = Math.max(...recentTraining.map(getDistance), 1);

  const weeklyData = buildWeeklyData(training);
  const maxWeekDistance = Math.max(...weeklyData.map((w) => w.distance), 1);

  const paceSessions = timedTraining.slice(-8);
  const paceValues = paceSessions.map((s) => getPacePer100(s));
  const slowestPace = Math.max(...paceValues, 1);
  const fastestPace = Math.min(...paceValues, slowestPace);

  return (
    <div className="graphs-page">
      <div className="graphs-header">
        <p className="graphs-kicker">Elite swim intelligence</p>
        <h1 className="graphs-title">Graphs</h1>
        <p className="graphs-subtitle">
          Training load, race pacing, PBs and split intelligence.
        </p>
      </div>

      <section className="graphs-hero-card">
        <div>
          <p className="graphs-card-label">Race intelligence</p>
          <h2 className="graphs-hero-title">
            {latestRace
              ? `${latestRace.event} · ${latestRace.finalTime}`
              : "Log a race to unlock race intelligence"}
          </h2>
          <p className="graphs-hero-text">
            {latestRace
              ? latestRaceGap === 0
                ? "This is your current PB for this event."
                : latestRaceGap > 0
                ? `${formatSignedSeconds(latestRaceGap)} off your PB.`
                : `${formatSignedSeconds(latestRaceGap)} faster than your previous PB.`
              : "Race Log powers PB tracking, split analysis and target comparison."}
          </p>
        </div>

        <div className="graphs-score-ring">
          <span>{raceScore}</span>
          <small>race</small>
        </div>
      </section>

      <div className="graphs-stats">
        <StatCard title="Total distance" value={formatDistance(totalDistance)} />
        <StatCard title="Training sessions" value={totalSessions} />
        <StatCard title="Average swim" value={formatDistance(averageDistance)} />
        <StatCard title="Races logged" value={races.length} />
      </div>

      <div className="graphs-stats">
        <StatCard
          title="Weighted pace /100"
          value={weightedPace ? `${formatPace(weightedPace)}` : "--"}
        />
        <StatCard
          title="Best valid /100"
          value={bestTrainingPace ? `${formatPace(bestTrainingPace)}` : "--"}
        />
        <StatCard
          title="Best event"
          value={pbBoard[0] ? pbBoard[0].event : "--"}
        />
        <StatCard
          title="Latest race gap"
          value={latestRace ? formatSignedSeconds(latestRaceGap) : "--"}
        />
      </div>

      <section className="graphs-card">
        <div className="graphs-card-header">
          <div>
            <p className="graphs-card-label">PB board</p>
            <h2 className="graphs-card-title">Best times by event</h2>
          </div>
        </div>

        {pbBoard.length === 0 ? (
          <EmptyState text="Add races in Race Log and your PB board will build automatically." />
        ) : (
          <div className="graphs-session-list">
            {pbBoard.map((pb, index) => (
              <div className="graphs-session" key={pb.event}>
                <div>
                  <strong className="graphs-session-title">
                    #{index + 1} · {pb.event}
                  </strong>
                  <p className="graphs-session-meta">
                    {pb.course || "Course unknown"} · {pb.date || "No date"}
                    {pb.meet ? ` · ${pb.meet}` : ""}
                  </p>
                </div>
                <strong className="graphs-session-distance">
                  {formatSeconds(pb.seconds)}
                </strong>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="graphs-card">
        <div className="graphs-card-header">
          <div>
            <p className="graphs-card-label">Latest race split analysis</p>
            <h2 className="graphs-card-title">
              {latestRace ? latestRace.event : "No race selected"}
            </h2>
          </div>
        </div>

        {!latestRace ? (
          <EmptyState text="Log a race to unlock split analysis." />
        ) : latestSplits.length < 2 ? (
          <EmptyState text="This race has no splits. Add splits like 28.40, 30.00 in Race Log." />
        ) : (
          <>
            <div className="graphs-split-summary">
              <StatCard title="Fastest split" value={formatSeconds(splitAnalysis.fastest)} />
              <StatCard title="Slowest split" value={formatSeconds(splitAnalysis.slowest)} />
              <StatCard title="Spread" value={formatSeconds(splitAnalysis.spread)} />
              <StatCard title="Pattern" value={splitAnalysis.pattern} />
            </div>

            <div className="graphs-split-bars">
              {latestSplits.map((split, index) => {
                const width =
                  100 -
                  ((split.seconds - splitAnalysis.fastest) /
                    Math.max(splitAnalysis.spread, 1)) *
                    45;

                return (
                  <div className="graphs-wide-row" key={index}>
                    <div className="graphs-wide-top">
                      <span>Split {split.label}</span>
                      <strong>{formatSeconds(split.seconds)}</strong>
                    </div>
                    <div className="graphs-wide-track">
                      <div
                        className={`graphs-wide-fill ${
                          split.seconds === splitAnalysis.fastest
                            ? "green"
                            : split.seconds === splitAnalysis.slowest
                            ? "red"
                            : "purple"
                        }`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="graphs-insight">
              <strong>Coach read</strong>
              <p>{splitAnalysis.message}</p>
            </div>
          </>
        )}
      </section>

      <section className="graphs-card">
        <div className="graphs-card-header">
          <div>
            <p className="graphs-card-label">Target vs actual</p>
            <h2 className="graphs-card-title">Ideal even split comparison</h2>
          </div>
        </div>

        {!latestRace || latestSplits.length < 2 ? (
          <EmptyState text="Needs a race with final time and splits." />
        ) : (
          <div className="graphs-session-list">
            {buildTargetComparison(latestRace, latestSplits).map((row) => (
              <div className="graphs-session" key={row.label}>
                <div>
                  <strong className="graphs-session-title">
                    Split {row.label}
                  </strong>
                  <p className="graphs-session-meta">
                    Target {formatSeconds(row.target)} · Actual {formatSeconds(row.actual)}
                  </p>
                </div>
                <strong
                  className={`graphs-session-distance ${
                    row.diff > 0 ? "bad" : "good"
                  }`}
                >
                  {formatSignedSeconds(row.diff)}
                </strong>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="graphs-card">
        <div className="graphs-card-header">
          <div>
            <p className="graphs-card-label">Pace trend</p>
            <h2 className="graphs-card-title">Training pace per 100m</h2>
          </div>
        </div>

        {paceSessions.length === 0 ? (
          <EmptyState text="Add training duration to unlock pace trend." />
        ) : (
          <div className="graphs-pace-chart">
            {paceSessions.map((session, index) => {
              const pace = getPacePer100(session);
              const range = Math.max(slowestPace - fastestPace, 0.1);
              const height = 150 - ((pace - fastestPace) / range) * 115;

              return (
                <div className="graphs-pace-point-wrap" key={index}>
                  <div className="graphs-pace-track">
                    <div
                      className={`graphs-pace-point ${getPaceZoneClass(pace, weightedPace)}`}
                      style={{ bottom: `${Math.max(height, 18)}px` }}
                    />
                  </div>
                  <p className="graphs-bar-value">{formatPace(pace)}</p>
                  <p className="graphs-bar-label">{shortDate(getDate(session))}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="graphs-card">
        <div className="graphs-card-header">
          <div>
            <p className="graphs-card-label">Pace zones</p>
            <h2 className="graphs-card-title">Training speed profile</h2>
          </div>
        </div>

        {paceSessions.length === 0 ? (
          <EmptyState text="Pace zones need training distance and time." />
        ) : (
          <div className="graphs-zone-list">
            {buildPaceZones(paceSessions, weightedPace).map((zone) => (
              <div className="graphs-zone-row" key={zone.name}>
                <div className="graphs-wide-top">
                  <span>{zone.name}</span>
                  <strong>{zone.count} sessions</strong>
                </div>
                <div className="graphs-wide-track">
                  <div
                    className={`graphs-wide-fill ${zone.className}`}
                    style={{ width: `${zone.width}%` }}
                  />
                </div>
                <p className="graphs-zone-note">{zone.note}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="graphs-card">
        <div className="graphs-card-header">
          <div>
            <p className="graphs-card-label">Distance trend</p>
            <h2 className="graphs-card-title">Recent training sessions</h2>
          </div>
        </div>

        {recentTraining.length === 0 ? (
          <EmptyState text="Add training sessions to build your volume graph." />
        ) : (
          <div className="graphs-chart">
            {recentTraining.map((session, index) => {
              const distance = getDistance(session);
              const height = Math.max((distance / maxRecentDistance) * 160, 16);

              return (
                <div className="graphs-bar" key={index}>
                  <div className="graphs-bar-track">
                    <div
                      className="graphs-bar-fill"
                      style={{ height: `${height}px` }}
                    />
                  </div>
                  <p className="graphs-bar-value">{formatDistance(distance)}</p>
                  <p className="graphs-bar-label">{shortDate(getDate(session))}</p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="graphs-card">
        <div className="graphs-card-header">
          <div>
            <p className="graphs-card-label">Weekly load</p>
            <h2 className="graphs-card-title">Training volume by week</h2>
          </div>
        </div>

        {weeklyData.length === 0 ? (
          <EmptyState text="Weekly totals will appear once you log dated training sessions." />
        ) : (
          <div className="graphs-wide-bars">
            {weeklyData.map((week) => {
              const width = Math.max((week.distance / maxWeekDistance) * 100, 5);

              return (
                <div className="graphs-wide-row" key={week.label}>
                  <div className="graphs-wide-top">
                    <span>{week.label}</span>
                    <strong>{formatDistance(week.distance)}</strong>
                  </div>
                  <div className="graphs-wide-track">
                    <div
                      className="graphs-wide-fill"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function StatCard({ title, value }) {
  return (
    <div className="graphs-stat-card">
      <p className="graphs-stat-title">{title}</p>
      <h3 className="graphs-stat-value">{value}</h3>
    </div>
  );
}

function EmptyState({ text }) {
  return (
    <div className="graphs-empty">
      <h3>No data yet</h3>
      <p>{text}</p>
    </div>
  );
}

function getDistance(s) {
  return Number(s.distance || s.distanceMeters || s.meters || 0);
}

function getDate(s) {
  return s.date || s.sessionDate || s.createdAt || "No date added";
}

function getMinutes(s) {
  const raw =
    s.minutes ||
    s.duration ||
    s.timeMinutes ||
    s.time ||
    s.durationText ||
    s.totalTime ||
    0;

  return parseTimeToMinutes(raw);
}

function getPacePer100(session) {
  const distance = getDistance(session);
  const minutes = getMinutes(session);

  if (distance <= 0 || minutes <= 0) return 0;

  return minutes / (distance / 100);
}

function calculateWeightedAveragePace(sessions) {
  const totalDistance = sessions.reduce((sum, s) => sum + getDistance(s), 0);
  const totalMinutes = sessions.reduce((sum, s) => sum + getMinutes(s), 0);

  if (totalDistance <= 0 || totalMinutes <= 0) return 0;

  return totalMinutes / (totalDistance / 100);
}

function calculateBestPace(sessions) {
  if (!sessions.length) return 0;
  return Math.min(...sessions.map(getPacePer100).filter(Boolean));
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

function getRaceSplits(race) {
  const splitSeconds = race.splitSeconds || [];
  const splits = race.splits || [];

  if (Array.isArray(splitSeconds) && splitSeconds.length) {
    return splitSeconds
      .map((seconds, index) => ({
        label: `${index + 1}`,
        seconds: Number(seconds),
      }))
      .filter((s) => s.seconds > 0);
  }

  if (Array.isArray(splits)) {
    return splits
      .map((split, index) => ({
        label: `${index + 1}`,
        seconds: parseTimeToSeconds(split),
      }))
      .filter((s) => s.seconds > 0);
  }

  return [];
}

function analyseSplits(splits) {
  const times = splits.map((s) => s.seconds);
  const fastest = Math.min(...times);
  const slowest = Math.max(...times);
  const spread = slowest - fastest;

  const firstHalf = times.slice(0, Math.ceil(times.length / 2));
  const secondHalf = times.slice(Math.floor(times.length / 2));

  const firstAvg = average(firstHalf);
  const secondAvg = average(secondHalf);

  let pattern = "Even";
  let message = "Your splits are controlled with no major fade.";

  if (secondAvg < firstAvg - 0.75) {
    pattern = "Negative";
    message = "Strong finish. Your second half is faster than your first.";
  } else if (secondAvg > firstAvg + 0.75) {
    pattern = "Fade";
    message = "You faded in the second half. You may have gone out too hard.";
  }

  if (spread > 4) {
    message += " The split spread is wide, so pacing consistency needs work.";
  }

  return { fastest, slowest, spread, pattern, message };
}

function buildTargetComparison(race, splits) {
  const finalSeconds = Number(race.finalSeconds || parseTimeToSeconds(race.finalTime));
  if (!finalSeconds || !splits.length) return [];

  const target = finalSeconds / splits.length;

  return splits.map((split) => ({
    label: split.label,
    target,
    actual: split.seconds,
    diff: split.seconds - target,
  }));
}

function calculateRaceScore(race, pb, splitAnalysis) {
  if (!race) return 0;

  let score = 70;

  if (pb) {
    const raceSeconds = Number(race.finalSeconds || parseTimeToSeconds(race.finalTime));
    const gap = raceSeconds - pb.seconds;

    if (gap <= 0) score += 20;
    else if (gap <= 1) score += 12;
    else if (gap <= 3) score += 6;
    else score -= 6;
  }

  if (splitAnalysis) {
    if (splitAnalysis.pattern === "Negative") score += 8;
    if (splitAnalysis.pattern === "Even") score += 5;
    if (splitAnalysis.pattern === "Fade") score -= 8;
    if (splitAnalysis.spread > 4) score -= 5;
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}

function buildPaceZones(sessions, averagePace) {
  const zones = [
    {
      name: "Attack pace",
      count: 0,
      className: "green",
      note: "Faster than your normal training rhythm.",
    },
    {
      name: "Controlled pace",
      count: 0,
      className: "blue",
      note: "Close to your current average pace.",
    },
    {
      name: "Recovery pace",
      count: 0,
      className: "purple",
      note: "Slower aerobic or technical work.",
    },
  ];

  sessions.forEach((session) => {
    const pace = getPacePer100(session);

    if (pace <= averagePace * 0.94) zones[0].count += 1;
    else if (pace <= averagePace * 1.08) zones[1].count += 1;
    else zones[2].count += 1;
  });

  const maxCount = Math.max(...zones.map((z) => z.count), 1);

  return zones.map((zone) => ({
    ...zone,
    width: Math.max((zone.count / maxCount) * 100, zone.count > 0 ? 8 : 0),
  }));
}

function getPaceZoneClass(pace, average) {
  if (!average) return "blue";
  if (pace <= average * 0.94) return "green";
  if (pace <= average * 1.08) return "blue";
  return "purple";
}

function buildWeeklyData(training) {
  const weeks = {};

  training.forEach((session) => {
    const date = new Date(getDate(session));
    if (Number.isNaN(date.getTime())) return;

    const weekStart = new Date(date);
    weekStart.setDate(date.getDate() - date.getDay() + 1);

    const key = weekStart.toISOString().slice(0, 10);
    const label = `${weekStart.getDate()}/${weekStart.getMonth() + 1}`;

    if (!weeks[key]) weeks[key] = { label, distance: 0 };
    weeks[key].distance += getDistance(session);
  });

  return Object.values(weeks).slice(-6);
}

function average(values) {
  if (!values.length) return 0;
  return values.reduce((sum, v) => sum + v, 0) / values.length;
}

function parseTimeToMinutes(value) {
  if (!value) return 0;
  if (typeof value === "number") return value;

  const text = String(value).trim();
  if (!text.includes(":")) return Number(text) || 0;

  const parts = text.split(":").map(Number);

  if (parts.length === 2) return parts[0] + parts[1] / 60;
  if (parts.length === 3) return parts[0] * 60 + parts[1] + parts[2] / 60;

  return 0;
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

function formatDistance(distance) {
  if (!distance) return "0m";
  if (distance >= 1000) return `${(distance / 1000).toFixed(1)}km`;
  return `${distance}m`;
}

function formatPace(minutesPer100) {
  if (!minutesPer100) return "--";

  const mins = Math.floor(minutesPer100);
  const secs = Math.round((minutesPer100 - mins) * 60);

  return `${mins}:${String(secs).padStart(2, "0")}`;
}

function formatSeconds(seconds) {
  if (!seconds && seconds !== 0) return "--";

  const mins = Math.floor(seconds / 60);
  const secs = Math.round((seconds % 60) * 100) / 100;

  if (mins <= 0) return secs.toFixed(2);

  return `${mins}:${String(secs.toFixed(2)).padStart(5, "0")}`;
}

function formatSignedSeconds(seconds) {
  if (!seconds && seconds !== 0) return "--";
  if (Math.abs(seconds) < 0.01) return "PB";

  const sign = seconds > 0 ? "+" : "-";
  return `${sign}${Math.abs(seconds).toFixed(2)}s`;
}

function shortDate(dateValue) {
  if (!dateValue || dateValue === "No date added") return "No date";

  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return String(dateValue).slice(0, 6);

  return `${date.getDate()}/${date.getMonth() + 1}`;
}