// ai.js

import axios from "axios";
import dotenv from "dotenv";
import { SYSTEM_PROMPT } from "../constant.js";

dotenv.config();

// Function to call AI API for log analysis (use OpenAI's Chat Completions API)
export async function analyzeLogs(logText) {
  try {
    // Prepare messages for chat model
    const messages = [
      {
        role: "system",
        content: SYSTEM_PROMPT,
      },
      {
        role: "user",
        content: `
Analyze this Circle CI failure:

${logText}
        `,
      },
    ];

    // Call AI API
    const response = await axios.post(
      `${process.env.AI_API_URL}/v1/chat/completions`,
      {
        model: process.env.MODEL_NAME,
        messages,
        temperature: 0.1, // Temperature controls creativity of the AI’s response
      },
      {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${process.env.AI_API_KEY}`,
        },
      }
    );

    // Validate response
    if (!response.data?.choices?.[0]?.message?.content) {
      throw new Error("Invalid AI response format");
    }

    let output = response.data.choices[0].message.content;

    // Extra safety cleanup (removes unwanted bullets if AI still adds)
    output = output.replace(/[*•-]/g, "");
    return output.trim();
  }
  catch (error) {
    console.error("AI Analysis Error:", error.message);
    return "Failed to analyze logs.";
  }
}