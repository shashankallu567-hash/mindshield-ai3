// Emotion analysis using OpenAI via Replit AI Integrations
// Detects emotions from text, identifies hidden stress, predicts burnout risk

import { openai } from "@workspace/integrations-openai-ai-server";

export type Emotion = "joy" | "sadness" | "anger" | "fear" | "love" | "surprise" | "neutral";
export type BurnoutRisk = "HIGH" | "MEDIUM" | "LOW";

// Stress keywords for hidden emotion detection
const STRESS_KEYWORDS = [
  "tired", "burned out", "burnout", "overwhelmed", "exhausted",
  "can't handle", "cannot handle", "stressed", "stress", "drained",
  "worn out", "fatigued", "overworked", "suffocating", "breaking down",
  "can't cope", "too much", "falling apart", "losing it"
];

// Emotion keyword mapping for fallback detection
const EMOTION_KEYWORDS: Record<Emotion, string[]> = {
  joy: ["happy", "great", "wonderful", "excited", "amazing", "fantastic", "glad", "joyful", "thrilled", "cheerful", "elated", "delighted", "good"],
  sadness: ["sad", "depressed", "unhappy", "miserable", "crying", "tears", "heartbroken", "hopeless", "lonely", "down", "blue", "grief", "sorrow", "lost"],
  anger: ["angry", "furious", "mad", "rage", "hate", "annoyed", "frustrated", "irritated", "outraged", "livid", "upset", "infuriated", "resentful"],
  fear: ["scared", "afraid", "terrified", "anxious", "nervous", "worried", "panic", "dread", "frightened", "horror", "phobia", "uneasy"],
  love: ["love", "adore", "cherish", "devoted", "affection", "caring", "tender", "romantic", "passionate", "fond", "miss", "attached"],
  surprise: ["surprised", "shocked", "astonished", "amazed", "unexpected", "unbelievable", "wow", "incredible", "stunned", "speechless"],
  neutral: ["okay", "fine", "alright", "normal", "usual", "average", "so-so", "mediocre", "whatever", "nothing special"]
};

// Wellness suggestions per emotion
const WELLNESS_SUGGESTIONS: Record<Emotion, string[]> = {
  joy: [
    "Keep spreading your positive energy! Share your joy with someone today.",
    "Your happiness is wonderful — document this feeling in a gratitude journal.",
    "Great mood! Channel this energy into a creative project or help someone."
  ],
  sadness: [
    "It's okay to feel sad. Try gentle breathing exercises or talk to someone you trust.",
    "Be kind to yourself today. Consider a short walk in nature or listening to calming music.",
    "Reach out to a friend or loved one — connection can lift your spirits."
  ],
  anger: [
    "Take a few deep breaths. Try counting to 10 before responding to what upset you.",
    "Physical activity like a brisk walk can help release anger healthily.",
    "Try journaling your feelings — writing can help process and release anger."
  ],
  fear: [
    "Try the 5-4-3-2-1 grounding technique: name 5 things you see, 4 you hear, 3 you can touch.",
    "Deep breathing activates your calm response. Inhale for 4 counts, hold for 4, exhale for 6.",
    "Remember: most fears don't come true. Challenge anxious thoughts with facts."
  ],
  love: [
    "Beautiful! Express your love to those who matter. A kind word goes a long way.",
    "Loving feelings boost your wellbeing. Practice self-love too — you deserve it.",
    "Share your warmth — send a message to someone you care about right now."
  ],
  surprise: [
    "Surprises keep life interesting! Take a moment to process what happened.",
    "Unexpected events are opportunities to grow and adapt.",
    "Embrace the unexpected with curiosity rather than resistance."
  ],
  neutral: [
    "A calm, neutral state is healthy. Use this balanced energy to tackle goals.",
    "Sometimes ordinary moments are the most peaceful. Practice mindful presence.",
    "Try a new activity today to spark some excitement and engagement."
  ]
};

const BURNOUT_SUGGESTIONS: Record<BurnoutRisk, string> = {
  HIGH: "⚠️ High burnout risk detected. Please prioritize rest, set boundaries, and consider speaking to a mental health professional. Take breaks and avoid overcommitting.",
  MEDIUM: "🔔 Moderate stress levels noted. Practice self-care routines like regular sleep, hydration, and short breaks throughout your day.",
  LOW: "✅ Your emotional state looks healthy. Keep up the positive habits and stay mindful of your wellbeing."
};

// Detect hidden emotions based on stress keywords
export function detectHiddenEmotion(text: string): string {
  const lower = text.toLowerCase();
  for (const keyword of STRESS_KEYWORDS) {
    if (lower.includes(keyword)) {
      return "possible stress";
    }
  }
  return "none";
}

// Predict burnout risk based on emotion
export function predictBurnoutRisk(emotion: Emotion): BurnoutRisk {
  if (emotion === "fear" || emotion === "sadness" || emotion === "anger") {
    return "HIGH";
  } else if (emotion === "neutral") {
    return "MEDIUM";
  }
  return "LOW";
}

// Keyword-based emotion detection (fallback)
function detectEmotionFromKeywords(text: string): { emotion: Emotion; confidence: number } {
  const lower = text.toLowerCase();
  const scores: Record<Emotion, number> = {
    joy: 0, sadness: 0, anger: 0, fear: 0, love: 0, surprise: 0, neutral: 0
  };

  for (const [emotion, keywords] of Object.entries(EMOTION_KEYWORDS)) {
    for (const keyword of keywords) {
      if (lower.includes(keyword)) {
        scores[emotion as Emotion]++;
      }
    }
  }

  let maxEmotion: Emotion = "neutral";
  let maxScore = 0;

  for (const [emotion, score] of Object.entries(scores)) {
    if (score > maxScore) {
      maxScore = score;
      maxEmotion = emotion as Emotion;
    }
  }

  const confidence = maxScore > 0 ? Math.min(0.5 + maxScore * 0.1, 0.95) : 0.4;
  return { emotion: maxEmotion, confidence };
}

// AI-powered emotion detection using OpenAI via Replit integration
async function detectEmotionWithAI(message: string): Promise<{ emotion: Emotion; confidence: number }> {
  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content: `You are an emotion detection AI. Analyze the user's message and detect the primary emotion.
You must respond with ONLY a JSON object in this exact format:
{"emotion": "<emotion>", "confidence": <0.0-1.0>}

Valid emotions: joy, sadness, anger, fear, love, surprise, neutral

Rules:
- joy: happiness, excitement, contentment
- sadness: grief, melancholy, disappointment  
- anger: frustration, rage, irritation
- fear: anxiety, worry, nervousness
- love: affection, caring, warmth
- surprise: shock, amazement, astonishment
- neutral: calm, balanced, neither positive nor negative`
      },
      {
        role: "user",
        content: message
      }
    ],
    max_completion_tokens: 50
  });

  const content = response.choices[0]?.message?.content?.trim();
  if (!content) throw new Error("Empty AI response");

  const parsed = JSON.parse(content) as { emotion: string; confidence: number };
  const validEmotions: Emotion[] = ["joy", "sadness", "anger", "fear", "love", "surprise", "neutral"];
  if (!validEmotions.includes(parsed.emotion as Emotion)) {
    throw new Error("Invalid emotion from AI");
  }

  return { emotion: parsed.emotion as Emotion, confidence: parsed.confidence };
}

// Main emotion analysis function
export async function analyzeEmotion(message: string): Promise<{
  emotion: Emotion;
  hiddenEmotion: string;
  burnoutRisk: BurnoutRisk;
  wellnessSuggestion: string;
  confidence: number;
}> {
  let emotion: Emotion;
  let confidence: number;

  try {
    const aiResult = await detectEmotionWithAI(message);
    emotion = aiResult.emotion;
    confidence = aiResult.confidence;
  } catch (err) {
    console.warn("AI detection failed, using keyword fallback:", err);
    const keywordResult = detectEmotionFromKeywords(message);
    emotion = keywordResult.emotion;
    confidence = keywordResult.confidence;
  }

  const hiddenEmotion = detectHiddenEmotion(message);

  // Adjust for hidden stress
  let finalEmotion = emotion;
  if (hiddenEmotion === "possible stress" && (emotion === "neutral" || emotion === "joy")) {
    finalEmotion = "neutral";
    confidence = Math.max(confidence - 0.1, 0.3);
  }

  const burnoutRisk = predictBurnoutRisk(finalEmotion);
  const suggestions = WELLNESS_SUGGESTIONS[finalEmotion];
  const wellnessSuggestion = suggestions[Math.floor(Math.random() * suggestions.length)];
  const burnoutNote = BURNOUT_SUGGESTIONS[burnoutRisk];

  return {
    emotion: finalEmotion,
    hiddenEmotion,
    burnoutRisk,
    wellnessSuggestion: `${wellnessSuggestion}\n\n${burnoutNote}`,
    confidence
  };
}

// Calculate emotional stability score from history
export function calculateStabilityScore(records: Array<{ emotion: string; burnoutRisk: string }>): number {
  if (records.length === 0) return 75;

  let score = 100;
  for (const record of records) {
    if (record.burnoutRisk === "HIGH") score -= 15;
    else if (record.burnoutRisk === "MEDIUM") score -= 5;
    else score += 2;
  }

  return Math.max(0, Math.min(100, score));
}

// Determine dominant emotion from history
export function getDominantEmotion(records: Array<{ emotion: string }>): string {
  if (records.length === 0) return "neutral";

  const counts: Record<string, number> = {};
  for (const record of records) {
    counts[record.emotion] = (counts[record.emotion] || 0) + 1;
  }

  return Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "neutral";
}

// Determine overall burnout level from history
export function getOverallBurnoutLevel(records: Array<{ burnoutRisk: string }>): string {
  if (records.length === 0) return "LOW";

  const high = records.filter(r => r.burnoutRisk === "HIGH").length;
  const medium = records.filter(r => r.burnoutRisk === "MEDIUM").length;
  const ratio = high / records.length;

  if (ratio >= 0.5) return "HIGH";
  if (ratio >= 0.25 || medium / records.length >= 0.5) return "MEDIUM";
  return "LOW";
}
