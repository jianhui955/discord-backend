export const BIRTHDAY_EVENT_CODE = "BIRTHDAY" as const;
export const CODES_EVENT_CODE = "CODES" as const;

export interface EventRemind {
  id: string;
  event_code: string;
  remind: boolean;
  channel_id: string | null;
  remind_time: string[] | null;
  updated_at: string;
}

export interface BirthdayReminderTemplate {
  id: string;
  content: string;
  status: boolean;
  created_at: string;
}
