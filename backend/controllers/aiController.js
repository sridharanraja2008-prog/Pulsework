import aiConfig from '../config/aiConfig.js';
import { askAI } from '../../ai/index.js';

/**
 * POST /api/ai/ask
 * Simple general-purpose AI prompt endpoint.
 */
export async function askGeneralAI(req, res, next) {
  try {
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    if (!prompt) {
      res.status(400);
      return next(new Error('Prompt is required.'));
    }

    const reply = await askAI(prompt, {
      apiKey: aiConfig.apiKey,
      model: aiConfig.model,
    });

    return res.status(200).json({
      model: aiConfig.model,
      reply,
    });
  } catch (err) {
    return next(err);
  }
}
