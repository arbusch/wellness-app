// api/controllers/summaryController.js
const { Op } = require('sequelize');
const {
  WeightHistory,
  ActivityLog,
  WellnessScoreHistory,
  HealthProfile,
} = require('../models');

/**
 * GET /summary
 * Auth required (req.user set by middleware)
 *
 * Returns an aggregated view of the user's health metrics without AI:
 * - weight trend (overall + last 30 days)
 * - activity frequency (last 7d + last 30d)
 * - wellness score latest + deltas
 * - goal context from HealthProfile
 */
exports.getSummary = async (req, res) => {
  try {
    const userId = req.user.id;

    // Time windows
    const now = new Date();
    const last7d = new Date(now);
    last7d.setDate(now.getDate() - 7);
    const last30d = new Date(now);
    last30d.setDate(now.getDate() - 30);

    // ---------- Health Profile ----------
    const profile = await HealthProfile.findOne({ where: { user_id: userId } });
    const goalKg = profile?.target_value ? Number(profile.target_value) : null;
    const startingWeightKg = profile?.starting_weight_kg ? Number(profile.starting_weight_kg) : null;
    const activityTargetDays = (profile?.activity_target_days ?? 3);

    // ---------- Weight History ----------
    const allWeights = await WeightHistory.findAll({
      where: { user_id: userId },
      order: [['date', 'ASC']],
    });

    const weightLast30 = await WeightHistory.findAll({
      where: { user_id: userId, date: { [Op.gte]: last30d } },
      order: [['date', 'ASC']],
    });

    const startWeight = allWeights.length ? Number(allWeights[0].weight_kg) : (profile?.weight_kg ?? null);
    const currentWeight = allWeights.length ? Number(allWeights[allWeights.length - 1].weight_kg) : (profile?.weight_kg ?? null);

    const weightChangeKg = (startWeight != null && currentWeight != null)
      ? Number((currentWeight - startWeight).toFixed(2))
      : null;

    const weightChangePct = (startWeight && currentWeight != null)
      ? Number((((currentWeight - startWeight) / startWeight) * 100).toFixed(2))
      : null;

    const trend =
      weightChangeKg == null ? 'unknown'
      : weightChangeKg < -0.1 ? 'down'
      : weightChangeKg > 0.1 ? 'up'
      : 'flat';

    const w30Start = weightLast30.length ? Number(weightLast30[0].weight_kg) : null;
    const w30End = weightLast30.length ? Number(weightLast30[weightLast30.length - 1].weight_kg) : null;
    const weight30DeltaKg = (w30Start != null && w30End != null) ? Number((w30End - w30Start).toFixed(2)) : null;

    // progress toward goal (if we have starting + goal + current)
    let progressToGoalPct = null;
    if (startingWeightKg != null && goalKg != null && currentWeight != null) {
      const totalNeeded = Math.abs(startingWeightKg - goalKg);
      const completed = Math.abs(startingWeightKg - currentWeight);
      progressToGoalPct = totalNeeded === 0 ? 100 : Math.max(0, Math.min(100, Number(((completed / totalNeeded) * 100).toFixed(1))));
    }

    // ---------- Activity (7d + 30d) ----------
    const activities7 = await ActivityLog.findAll({
      where: { user_id: userId, date: { [Op.gte]: last7d } },
      order: [['date', 'ASC']],
    });
    const activities30 = await ActivityLog.findAll({
      where: { user_id: userId, date: { [Op.gte]: last30d } },
      order: [['date', 'ASC']],
    });

    const summarizeActivity = (items) => {
      const byDay = new Map(); // yyyy-mm-dd -> [items]
      let totalMinutes = 0;
      const byType = {};

      for (const a of items) {
        const d = new Date(a.date);
        const key = d.toISOString().split('T')[0];
        if (!byDay.has(key)) byDay.set(key, []);
        byDay.get(key).push(a);

        const mins = Number(a.duration_min || 0);
        totalMinutes += mins;

        const t = String(a.activity_type || 'other');
        byType[t] = (byType[t] || 0) + 1;
      }

      const daysActive = byDay.size;
      const sessions = items.length;
      const avgSessionMin = sessions ? Number((totalMinutes / sessions).toFixed(1)) : 0;

      return { sessions, daysActive, totalMinutes, avgSessionMin, byType };
    };

    const act7 = summarizeActivity(activities7);
    const act30 = summarizeActivity(activities30);

    // ---------- Wellness score ----------
    const scores = await WellnessScoreHistory.findAll({
      where: { user_id: userId },
      order: [['date', 'ASC']],
    });

    const latestScore = scores.length ? scores[scores.length - 1] : null;
    const latestScoreValue = latestScore ? Number(latestScore.score) : null;

    // deltas: avg last 7d vs previous 7d, and last 30d vs previous 30d
    const filterByRange = (arr, from, to) => arr.filter(r => {
      const d = new Date(r.date);
      return d >= from && d <= to;
    });

    // helper to average score
    const avgScore = (arr) => {
      if (!arr.length) return null;
      const s = arr.reduce((acc, r) => acc + Number(r.score || 0), 0);
      return Number((s / arr.length).toFixed(1));
    };

    const d0 = now;
    const d7 = new Date(now); d7.setDate(now.getDate() - 7);
    const d14 = new Date(now); d14.setDate(now.getDate() - 14);

    const d30 = new Date(now); d30.setDate(now.getDate() - 30);
    const d60 = new Date(now); d60.setDate(now.getDate() - 60);

    const last7 = filterByRange(scores, d7, d0);
    const prev7 = filterByRange(scores, d14, d7);
    const last30 = filterByRange(scores, d30, d0);
    const prev30 = filterByRange(scores, d60, d30);

    const avgLast7 = avgScore(last7);
    const avgPrev7 = avgScore(prev7);
    const avgLast30 = avgScore(last30);
    const avgPrev30 = avgScore(prev30);

    const delta7 = (avgLast7 != null && avgPrev7 != null) ? Number((avgLast7 - avgPrev7).toFixed(1)) : null;
    const delta30 = (avgLast30 != null && avgPrev30 != null) ? Number((avgLast30 - avgPrev30).toFixed(1)) : null;

    // ---------- Response ----------
    return res.json({
      period: {
        now: now.toISOString(),
        last7d: last7d.toISOString(),
        last30d: last30d.toISOString(),
      },
      profile: {
        goalKg,
        startingWeightKg,
        activityTargetDays,
        goalType: profile?.goal_type || null,
      },
      weight: {
        startKg: startWeight,
        currentKg: currentWeight,
        changeKg: weightChangeKg,
        changePct: weightChangePct,
        trend,
        last30dDeltaKg: weight30DeltaKg,
        goalKg,
        progressToGoalPct,
        historyCount: allWeights.length,
      },
      activity: {
        last7d: act7,
        last30d: act30,
      },
      wellness: {
        latest: latestScoreValue != null ? { score: latestScoreValue, date: latestScore.date } : null,
        averageLast7d: avgLast7,
        averagePrev7d: avgPrev7,
        delta7d: delta7,
        averageLast30d: avgLast30,
        averagePrev30d: avgPrev30,
        delta30d: delta30,
        samples: scores.length,
      },
    });
  } catch (err) {
    console.error('Summary error:', err);
    return res.status(500).json({ error: 'Failed to build summary' });
  }
};
