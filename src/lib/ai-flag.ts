// ClassLane AI shows a "Coming soon" screen until NEXT_PUBLIC_AI_ENABLED="true"
// (and ANTHROPIC_API_KEY) are set in the environment.
export const AI_ENABLED = process.env.NEXT_PUBLIC_AI_ENABLED === "true";
