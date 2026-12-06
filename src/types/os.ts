export type MainTab =
  | 'launcher'
  | 'workspace'
  | 'companion'
  | 'designs'
  | 'permissions'
  | 'tutorial';

export type CrossDeviceThemeId =
  | 'pearl-teal'
  | 'paper-terracotta'
  | 'mist-sage'
  | 'alabaster-berry'
  | 'sand-amber'
  | 'ice-pine'
  | 'obsidian-lime'
  | 'graphite-copper'
  | 'charcoal-emerald'
  | 'onyx-crimson';

export type WorkspaceSection =
  | 'dashboard'
  | 'folders'
  | 'files'
  | 'pflegias'
  | 'planner'
  | 'learning'
  | 'calculator';

export type LearningToolTab = 'ai' | 'scanner' | 'slides' | 'cards' | 'tasks';

export type CeReihe = '2er-Reihe' | '3er-Reihe' | '4er-Reihe' | '5er-Reihe';

export type DocumentKind =
  | 'notiz'
  | 'schulbuchseite'
  | 'arbeitsblatt'
  | 'email'
  | 'praesentation'
  | 'spickzettel';

export type HighlightColor = 'gelb' | 'mint' | 'pink';

export interface TextHighlight {
  id: string;
  phrase: string;
  color: HighlightColor;
}

export interface SlidePage {
  heading: string;
  bullets: string[];
  speakerNotes?: string;
}

export interface SlideDeck {
  title: string;
  subtitle: string;
  slides: SlidePage[];
}

export interface StudyDocument {
  id: string;
  subjectId: string;
  title: string;
  kind: DocumentKind;
  ceReihe: CeReihe;
  pageRef?: string;
  content: string;
  updatedAt: string;
  highlights?: TextHighlight[];
  slides?: SlideDeck;
}

export interface SubjectFolder {
  id: string;
  name: string;
  ceReihe: CeReihe;
  color: string;
  teacher: string;
  room: string;
}

export interface PflegiasChapter {
  id: string;
  title: string;
  pages: string;
  summary: string;
  studyContent: string;
}

export interface PflegiasBook {
  id: string;
  title: string;
  subtitle: string;
  subjectId: string;
  ceReihe: CeReihe;
  coverSrc: string;
  accentHex: string;
  chapters: PflegiasChapter[];
}

export interface PlannerEntry {
  id: string;
  day: string;
  timeRange: string;
  subject: string;
  room: string;
  teacher: string;
  ceReihe: CeReihe;
  completed: boolean;
}

export interface FlashcardItem {
  id: string;
  subject: string;
  front: string;
  back: string;
  mastered: boolean;
}

export interface StudyTask {
  id: string;
  subject: string;
  title: string;
  dueDate: string;
  done: boolean;
}

export interface OsAppItem {
  id: string;
  name: string;
  category: 'Schule' | 'Werkzeug' | 'Freizeit';
  url: string;
  allowedInSchoolMode: boolean;
  isSystemTool?: boolean;
  actionTarget?: {
    tab: MainTab;
    section?: WorkspaceSection;
  };
}

export type OsFunctionKey =
  | 'wifi'
  | 'bluetooth'
  | 'notifications'
  | 'camera'
  | 'multitasking'
  | 'mic';

export interface OsFunctionToggle {
  key: OsFunctionKey;
  label: string;
  description: string;
  allowedInSchoolMode: boolean;
}

export interface OsFileItem {
  id: string;
  name: string;
  folder: string;
  mimeType: string;
  sizeLabel: string;
  content: string;
  updatedAt: string;
  subjectId?: string;
}

export interface PairedDeviceInfo {
  deviceName: string;
  connected: boolean;
  appInstalled?: boolean;
  pairedAt?: string | null;
  lastSynced: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  body: string;
  timeLabel: string;
  category: 'Unterricht' | 'Sync' | 'System';
  read: boolean;
}

export interface WhatsAppChatMessage {
  id: string;
  sender: 'them' | 'me';
  text: string;
  timeLabel: string;
}

export interface WhatsAppChatItem {
  id: string;
  contactName: string;
  groupLabel?: string;
  lastMessage: string;
  timeLabel: string;
  unreadCount: number;
  allowedInSchoolMode: boolean;
  messages: WhatsAppChatMessage[];
}

export type WatchStickerId =
  | 'none'
  | 'ratte'
  | 'bone31'
  | 'feuerzeug'
  | 'bud'
  | 'joint'
  | 'klinge'
  | 'bong';

export interface WatchSticker {
  id: WatchStickerId;
  label: string;
  tagline: string;
  accentHex: string;
  imageSrc?: string;
  cropPosition?: string;
}

export type TutorialAudioMode = 'sound' | 'silent';

export type IntroStyle = 'hauptschule' | 'comic3panel';

export type LifecycleStage = 'boot' | 'intro' | 'auth' | 'app' | 'outro';

export interface TutorialStep {
  id: string;
  speaker: string;
  roleSubtitle: string;
  spotlightIndex: number;
  accentHex: string;
  voiceName: string;
  voiceStyle: string;
  pitch: number;
  rate: number;
  sentences: string[];
  text: string;
}

export interface UserProfile {
  name: string;
  email: string;
  role: 'Schüler' | 'Eltern/Admin';
  className: string;
}

export interface PinCredential {
  saltHex: string;
  hashHex: string;
}

export interface SystemErrorLog {
  id: string;
  timestamp: string;
  source: string;
  message: string;
}

export type PermissionStatusState = 'pending' | 'granted' | 'denied' | 'unsupported';

export interface TabletBootSetupState {
  setupCompleted: boolean;
  tabletStartEnabled: boolean;
  taskTakeoverEnabled: boolean;
  cameraGranted: PermissionStatusState;
  micGranted: PermissionStatusState;
  notificationsGranted: PermissionStatusState;
  storagePersisted: boolean;
  lastCheckedAt: string | null;
}

