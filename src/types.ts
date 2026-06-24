export interface Topic {
  id: number;
  textEn: string;
  textUr: string;
  category: 'Society' | 'Relationships' | 'Family' | 'Ethics' | 'Education' | 'Technology';
  color: string; // Color code for the segment
}

export type AppState =
  | 'IDLE'            // Ready to spin
  | 'SPINNING'        // Wheel is rotating
  | 'TOPIC_SHOWN'     // Chosen option shown, waiting to start 30s prep
  | 'PREP_RUNNING'    // 30s timer active (preparation time)
  | 'PREP_DONE'       // 30s timer is finished, waiting for Enter to countdown
  | 'COUNTDOWN'       // 3, 2, 1 phase
  | 'SPEECH_RUNNING'  // 2-minute timer active
  | 'SPEECH_DONE';    // Speech timer ended, showing celebration

export interface Round3Student {
  id: number;
  className: string;
  studentName: string;
  topic: {
    textEn: string;
    textUr: string;
  } | null;
  isFinished: boolean;
  isTopicRevealed: boolean;
}
