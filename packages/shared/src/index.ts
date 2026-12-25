export * from "./crypto";
export * from "./google";
export * from "./moodle";
export * from "./quickCapture";
export * from "./recurrence";
export * from "./telegram";
export * from "./time";

export type NotificationKind = "DIGEST" | "T24H" | "T2H" | "MANUAL";

export interface DigestData {
  upcomingDeadlines: {
    title: string;
    courseName: string | null;
    dueAt: string;
    url: string | null;
  }[];
  pendingTasks: {
    title: string;
    context: string | null;
  }[];
  flaggedEmails: {
    subject: string;
    from: string;
    snippet: string;
  }[];
}
