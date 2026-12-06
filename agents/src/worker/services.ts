import { Output, generateText } from "ai";
import { z } from "zod";
import type { WorkerName } from "@agent-investor/shared";
import { llm, llmTimeout } from "../llm.ts";

type Service = (input: string) => Promise<object>;

const Signal = z.object({
  sentiment: z.enum(["bullish", "bearish", "neutral"]),
  reason: z.string(),
});

const Tags = z.object({ tags: z.array(z.string()).min(1).max(5) });

const RentEstimate = z.object({
  area: z.string(),
  monthlyRentInr: z.object({ low: z.number().positive(), high: z.number().positive() }),
  note: z.string(),
});

export const SERVICES: Record<WorkerName, Service> = {
  researchbot: async (text) => {
    const { text: summary } = await generateText({
      model: llm(),
      abortSignal: llmTimeout(),
      prompt: `Summarize the following text in exactly 3 short lines.\n\n${text}`,
    });
    return { summary: summary.trim() };
  },
  signalbot: async (headline) => {
    const { output } = await generateText({
      model: llm(),
      abortSignal: llmTimeout(),
      output: Output.object({ schema: Signal }),
      prompt: `Classify the market sentiment of this headline as bullish, bearish or neutral, with a one-line reason.\nHeadline: ${headline}`,
    });
    return output;
  },
  rentdata: async (area) => {
    const { output } = await generateText({
      model: llm(),
      abortSignal: llmTimeout(),
      output: Output.object({ schema: RentEstimate }),
      prompt: `Estimate the typical monthly rent in INR for a 1BHK apartment in ${area}, Mumbai. Give a low-high range and a one-line note.`,
    });
    return output;
  },
  translatebot: async (text) => {
    const { text: translation } = await generateText({
      model: llm(),
      abortSignal: llmTimeout(),
      prompt: `Translate the following text into Hindi. Reply with the translation only.\n\n${text}`,
    });
    return { translation: translation.trim() };
  },
  tagbot: async (text) => {
    const { output } = await generateText({
      model: llm(),
      abortSignal: llmTimeout(),
      output: Output.object({ schema: Tags }),
      prompt: `Give up to 5 short topic tags for the following text.\n\n${text}`,
    });
    return output;
  },
};
