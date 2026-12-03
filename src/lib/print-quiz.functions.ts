import { createServerFn } from "@tanstack/react-start";
import { quizSchema } from "./print-quiz";

export const getPrintRecommendations = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => quizSchema.parse(input))
  .handler(async ({ data }) => {
    const { recommendPrints } = await import("./print-quiz.server");
    return recommendPrints(data);
  });