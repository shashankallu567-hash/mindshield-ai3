import { Router, type IRouter } from "express";
import { db, emotionRecordsTable } from "@workspace/db";
import { desc, sql } from "drizzle-orm";
import {
  AnalyzeMessageBody, AnalyzeMessageResponse, GetDashboardResponse,
  ChatWithAIBody, ChatWithAIResponse,
  AnalyzeVideoFrameBody, AnalyzeVideoFrameResponse,
  GetSpotifyPlaylistQueryParams, GetSpotifyPlaylistResponse
} from "@workspace/api-zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  analyzeEmotion,
  calculateStabilityScore,
  getDominantEmotion,
  getOverallBurnoutLevel,
  predictBurnoutRisk
} from "../lib/emotionAnalyzer.js";

const router: IRouter = Router();

// Spotify playlists mapped to emotions (public Spotify playlist IDs)
const SPOTIFY_PLAYLISTS: Record<string, { id: string; name: string }> = {
  joy: { id: "37i9dQZF1DXdPec7aLTmlC", name: "Happy Hits!" },
  sadness: { id: "37i9dQZF1DX3YSRoSdA634", name: "Life Sucks (Healing Playlist)" },
  anger: { id: "37i9dQZF1DWYcDQ1hSjOpY", name: "Calm Down & Breathe" },
  fear: { id: "37i9dQZF1DWXe9gFZP0gtP", name: "Peaceful Guitar" },
  love: { id: "37i9dQZF1DX50QitC6Oqtn", name: "Love Songs" },
  surprise: { id: "37i9dQZF1DX0XUsuxWHRQd", name: "Feel Good Friday" },
  neutral: { id: "37i9dQZF1DX8NTLI2TtZa6", name: "Deep Focus" },
  default: { id: "37i9dQZF1DX8NTLI2TtZa6", name: "Mindful Mix" }
};

// System prompt for the conversational AI wellness agent
const WELLNESS_AGENT_PROMPT = `You are MindShield AI, a compassionate mental wellness companion and emotional intelligence coach.

Your role is to:
1. ANALYZE the user's emotional state from their message
2. ANSWER any questions they ask (about mental health, stress, emotions, productivity, relationships, wellness, etc.)
3. PROVIDE specific, actionable solutions for their problems
4. SUGGEST coping strategies tailored to their detected emotion
5. Be warm, empathetic, and non-judgmental

Guidelines:
- Always respond to what the user actually asked or said
- If they're venting, validate their feelings first then offer solutions
- If they ask a direct question, answer it clearly
- Keep responses conversational, 2-4 paragraphs max
- Use specific, practical advice (not generic platitudes)
- Reference their emotional state naturally in your response
- For HIGH burnout risk: strongly emphasize rest and professional support
- For stress/hidden emotions: acknowledge the underlying tension

You have context about the user's detected emotions. Respond as a wise, caring friend who also happens to know psychology.`;

// POST /mindshield/analyze
router.post("/analyze", async (req, res) => {
  try {
    const body = AnalyzeMessageBody.parse(req.body);
    const result = await analyzeEmotion(body.message);

    await db.insert(emotionRecordsTable).values({
      message: body.message,
      emotion: result.emotion,
      hiddenEmotion: result.hiddenEmotion,
      burnoutRisk: result.burnoutRisk,
      confidence: result.confidence
    });

    res.json(AnalyzeMessageResponse.parse({
      emotion: result.emotion,
      hiddenEmotion: result.hiddenEmotion,
      burnoutRisk: result.burnoutRisk,
      wellnessSuggestion: result.wellnessSuggestion,
      confidence: result.confidence
    }));
  } catch (err) {
    console.error("Error analyzing message:", err);
    res.status(500).json({ error: "Failed to analyze message" });
  }
});

// POST /mindshield/chat — conversational AI that actually responds + analyzes
router.post("/chat", async (req, res) => {
  try {
    const body = ChatWithAIBody.parse(req.body);

    // First, detect emotion from the message
    const emotionResult = await analyzeEmotion(body.message);

    // Build conversation history for context
    const historyMessages = (body.history || []).map((h) => ({
      role: h.role as "user" | "assistant",
      content: h.content
    }));

    // Generate conversational AI response that actually answers the user
    const aiResponse = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: WELLNESS_AGENT_PROMPT },
        ...historyMessages,
        {
          role: "user",
          content: `[Detected emotion: ${emotionResult.emotion} (${Math.round(emotionResult.confidence * 100)}% confidence), hidden stress: ${emotionResult.hiddenEmotion}, burnout risk: ${emotionResult.burnoutRisk}]\n\nUser message: ${body.message}`
        }
      ],
      max_completion_tokens: 500
    });

    const reply = aiResponse.choices[0]?.message?.content ?? "I'm here to listen. Could you tell me more about how you're feeling?";

    // Store the record
    await db.insert(emotionRecordsTable).values({
      message: body.message,
      emotion: emotionResult.emotion,
      hiddenEmotion: emotionResult.hiddenEmotion,
      burnoutRisk: emotionResult.burnoutRisk,
      confidence: emotionResult.confidence
    });

    const playlist = SPOTIFY_PLAYLISTS[emotionResult.emotion] ?? SPOTIFY_PLAYLISTS.default;

    res.json(ChatWithAIResponse.parse({
      reply,
      emotion: emotionResult.emotion,
      hiddenEmotion: emotionResult.hiddenEmotion,
      burnoutRisk: emotionResult.burnoutRisk,
      confidence: emotionResult.confidence,
      spotifyPlaylistId: playlist.id
    }));
  } catch (err) {
    console.error("Error in chat:", err);
    res.status(500).json({ error: "Failed to process chat message" });
  }
});

// POST /mindshield/analyze-frame — analyze video frame for facial emotions
router.post("/analyze-frame", async (req, res) => {
  try {
    const body = AnalyzeVideoFrameBody.parse(req.body);

    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a facial emotion analysis AI. Analyze the face in the image and detect the primary emotion.
Respond with ONLY valid JSON: {"emotion": "<emotion>", "confidence": <0.0-1.0>, "description": "<brief observation>"}
Valid emotions: joy, sadness, anger, fear, love, surprise, neutral
If no face is clearly visible, use emotion: "neutral" with confidence: 0.3`
        },
        {
          role: "user",
          content: [
            {
              type: "image_url",
              image_url: {
                url: `data:image/jpeg;base64,${body.imageBase64}`,
                detail: "low"
              }
            },
            { type: "text", text: "What emotion does this person appear to be feeling?" }
          ] as Parameters<typeof openai.chat.completions.create>[0]["messages"][0]["content"]
        }
      ],
      max_completion_tokens: 100
    });

    const content = response.choices[0]?.message?.content?.trim() ?? "{}";
    let parsed: { emotion: string; confidence: number; description: string };

    try {
      parsed = JSON.parse(content);
    } catch {
      parsed = { emotion: "neutral", confidence: 0.4, description: "Unable to clearly detect emotion" };
    }

    const validEmotions = ["joy", "sadness", "anger", "fear", "love", "surprise", "neutral"];
    if (!validEmotions.includes(parsed.emotion)) {
      parsed.emotion = "neutral";
    }

    const burnoutRisk = predictBurnoutRisk(parsed.emotion as "joy" | "sadness" | "anger" | "fear" | "love" | "surprise" | "neutral");

    res.json(AnalyzeVideoFrameResponse.parse({
      emotion: parsed.emotion,
      confidence: parsed.confidence ?? 0.5,
      description: parsed.description ?? "Emotion detected from facial expression",
      burnoutRisk
    }));
  } catch (err) {
    console.error("Error analyzing frame:", err);
    res.status(500).json({ error: "Failed to analyze video frame" });
  }
});

// GET /mindshield/spotify-playlist — get playlist for emotion
router.get("/spotify-playlist", (req, res) => {
  try {
    const params = GetSpotifyPlaylistQueryParams.parse(req.query);
    const emotion = params.emotion.toLowerCase();
    const playlist = SPOTIFY_PLAYLISTS[emotion] ?? SPOTIFY_PLAYLISTS.default;

    res.json(GetSpotifyPlaylistResponse.parse({
      playlistId: playlist.id,
      playlistName: playlist.name,
      embedUrl: `https://open.spotify.com/embed/playlist/${playlist.id}?utm_source=generator&theme=0`,
      emotion
    }));
  } catch (err) {
    console.error("Error getting Spotify playlist:", err);
    res.status(500).json({ error: "Failed to get Spotify playlist" });
  }
});

// GET /mindshield/dashboard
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

    // Build weekly trend (last 7 days)
    const weeklyTrend = buildWeeklyTrend(records);
    const emotionBreakdown = buildEmotionBreakdown(records);

    const history = records.map(r => ({
      id: r.id,
      message: r.message,
      emotion: r.emotion,
      hiddenEmotion: r.hiddenEmotion,
      burnoutRisk: r.burnoutRisk,
      confidence: r.confidence,
      timestamp: r.timestamp.toISOString()
    }));

    res.json(GetDashboardResponse.parse({
      history,
      stabilityScore,
      dominantEmotion,
      burnoutLevel,
      weeklyTrend,
      emotionBreakdown
    }));
  } catch (err) {
    console.error("Error fetching dashboard:", err);
    res.status(500).json({ error: "Failed to fetch dashboard data" });
  }
});

function buildWeeklyTrend(records: Array<{ burnoutRisk: string; timestamp: Date }>): Array<{ date: string; score: number; count: number }> {
  const days: Record<string, { total: number; count: number }> = {};
  const now = new Date();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = d.toISOString().split("T")[0];
    days[key] = { total: 0, count: 0 };
  }

  for (const r of records) {
    const key = r.timestamp.toISOString().split("T")[0];
    if (key in days) {
      const riskScore = r.burnoutRisk === "HIGH" ? 30 : r.burnoutRisk === "MEDIUM" ? 60 : 90;
      days[key].total += riskScore;
      days[key].count++;
    }
  }

  return Object.entries(days).map(([date, { total, count }]) => ({
    date,
    score: count > 0 ? Math.round(total / count) : 75,
    count
  }));
}

function buildEmotionBreakdown(records: Array<{ emotion: string }>): Array<{ emotion: string; count: number; percentage: number }> {
  const counts: Record<string, number> = {};
  for (const r of records) {
    counts[r.emotion] = (counts[r.emotion] || 0) + 1;
  }
  const total = records.length || 1;
  return Object.entries(counts).map(([emotion, count]) => ({
    emotion,
    count,
    percentage: Math.round((count / total) * 100)
  }));
}

export default router;
