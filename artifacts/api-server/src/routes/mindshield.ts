import { Router, type IRouter } from "express";
import { db, emotionRecordsTable } from "@workspace/db";
import { desc } from "drizzle-orm";
import { AnalyzeMessageBody, AnalyzeMessageResponse, GetDashboardResponse } from "@workspace/api-zod";
import {
  analyzeEmotion,
  calculateStabilityScore,
  getDominantEmotion,
  getOverallBurnoutLevel
} from "../lib/emotionAnalyzer.js";

const router: IRouter = Router();

// POST /mindshield/analyze
// Accepts a message, runs emotion analysis, stores result, returns analysis
router.post("/analyze", async (req, res) => {
  try {
    const body = AnalyzeMessageBody.parse(req.body);

    const result = await analyzeEmotion(body.message);

    // Store the result in the database
    await db.insert(emotionRecordsTable).values({
      message: body.message,
      emotion: result.emotion,
      hiddenEmotion: result.hiddenEmotion,
      burnoutRisk: result.burnoutRisk,
      confidence: result.confidence
    });

    const response = AnalyzeMessageResponse.parse({
      emotion: result.emotion,
      hiddenEmotion: result.hiddenEmotion,
      burnoutRisk: result.burnoutRisk,
      wellnessSuggestion: result.wellnessSuggestion,
      confidence: result.confidence
    });

    res.json(response);
  } catch (err) {
    console.error("Error analyzing message:", err);
    res.status(500).json({ error: "Failed to analyze message" });
  }
});

// GET /mindshield/dashboard
// Returns emotional history and analytics for the dashboard
router.get("/dashboard", async (_req, res) => {
  try {
    const records = await db
      .select()
      .from(emotionRecordsTable)
      .orderBy(desc(emotionRecordsTable.timestamp))
      .limit(100);

    const stabilityScore = calculateStabilityScore(records);
    const dominantEmotion = getDominantEmotion(records);
    const burnoutLevel = getOverallBurnoutLevel(records);

    const history = records.map(r => ({
      id: r.id,
      message: r.message,
      emotion: r.emotion,
      hiddenEmotion: r.hiddenEmotion,
      burnoutRisk: r.burnoutRisk,
      confidence: r.confidence,
      timestamp: r.timestamp.toISOString()
    }));

    const response = GetDashboardResponse.parse({
      history,
      stabilityScore,
      dominantEmotion,
      burnoutLevel
    });

    res.json(response);
  } catch (err) {
    console.error("Error fetching dashboard:", err);
    res.status(500).json({ error: "Failed to fetch dashboard data" });
  }
});

export default router;
