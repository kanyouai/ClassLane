import type { Role } from "@prisma/client";

export const AI_EXAMPLES: Record<Role, string[]> = {
  ADMIN: [
    "Which students have unpaid balances?",
    "Show weak students in Math.",
    "Summarize this month's class performance.",
  ],
  TUTOR: [
    "Which of my students need help?",
    "Summarize this student's mistakes.",
    "What's the average mark in my classes?",
  ],
  ASSISTANT: [
    "What materials were uploaded to my classes recently?",
    "Which students are missing marks?",
    "Summarize open mistake drafts.",
  ],
  STUDENT: [
    "Explain my most recent lesson.",
    "What should I study today?",
    "What mistakes do I need to fix?",
  ],
  PARENT: [
    "How is my child doing?",
    "What is my child's remaining balance?",
    "What should my child practice?",
  ],
  SUPPORT: [],
};
