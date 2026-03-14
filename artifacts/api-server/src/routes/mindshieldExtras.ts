// Extra routes for voice transcription
import { Router, type IRouter } from "express";
import { openai } from "@workspace/integrations-openai-ai-server";

const router: IRouter = Router();

// POST /mindshield/transcribe — convert audio to text using Whisper
router.post("/transcribe", async (req, res) => {
  try {
    const { audioBase64, mimeType = "audio/webm" } = req.body as { audioBase64: string; mimeType?: string };
    if (!audioBase64) {
      res.status(400).json({ error: "audioBase64 is required" });
      return;
    }

    const buffer = Buffer.from(audioBase64, "base64");
    const ext = mimeType.includes("mp4") ? "mp4" : mimeType.includes("ogg") ? "ogg" : mimeType.includes("wav") ? "wav" : "webm";
    const filename = `recording.${ext}`;

    // Create a File object from the buffer (Node.js 20+ supports File globally)
    const audioFile = new File([buffer], filename, { type: mimeType });

    const transcription = await openai.audio.transcriptions.create({
      file: audioFile as Parameters<typeof openai.audio.transcriptions.create>[0]["file"],
      model: "gpt-4o-mini-transcribe",
      response_format: "json"
    });

    res.json({ text: transcription.text });
  } catch (err) {
    console.error("Transcription error:", err);
    res.status(500).json({ error: "Failed to transcribe audio" });
  }
});

export default router;
