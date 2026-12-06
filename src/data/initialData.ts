import type {
  FlashcardItem,
  NotificationItem,
  OsAppItem,
  OsFileItem,
  OsFunctionToggle,
  PflegiasBook,
  PlannerEntry,
  StudyDocument,
  StudyTask,
  SubjectFolder,
  TutorialStep,
  UserProfile,
  WatchSticker,
  WhatsAppChatItem,
} from '../types/os';

export const BONE31_ICON_IMAGE = '/assets/aistudio/bone31_app_icon_1796400265767_2d2c868e.jpg';
export const INTRO_BONE31_COMIC_IMAGE = '/assets/aistudio/intro_bone31_39ed0c7e.png';
export const HAUPTSCHULE_EMPTY_SET_IMAGE =
  '/assets/aistudio/hauptschule_empty_set_1796393037527_b5fc3fef.jpg';
export const TEAM_3D_IMAGE = '/assets/aistudio/skoolz_crew_trio_clean.png';
export const RATTE_3D_IMAGE = '/assets/aistudio/skoolz_character_ratte_1796405062978_00192506.jpg';
export const STICKER_FEUERZEUG_IMAGE = '/assets/aistudio/char_feuerzeug.png';
export const STICKER_BUD_IMAGE = '/assets/aistudio/char_bud.png';
export const STICKER_JOINT_IMAGE = '/assets/aistudio/char_joint.png';

export const PFLEGIAS_ANATOMY_COVER =
  '/assets/aistudio/pflegias_cover_anatomy_1796400265399_7a3dd806.jpg';
export const PFLEGIAS_PHARMA_COVER =
  '/assets/aistudio/pflegias_cover_pharma_1796400267794_532ebf4d.jpg';
export const PFLEGIAS_HYGIENE_COVER =
  '/assets/aistudio/pflegias_cover_hygiene_1796400266151_bf9e388f.jpg';

export const INTRO_SOURCES = [
  {
    category: 'Lehrplan & CE-Einheiten',
    title: 'Rahmenlehrpläne nach § 53 PflBG & PflAPrV (CE 01–CE 11)',
    detail:
      'Struktur der Curricularen Einheiten (CE) für die generalistische Pflegeausbildung statt klassischer Schulfächer wie Mathe oder Deutsch.',
  },
  {
    category: 'Fachbibliothek & Leitlinien',
    title: 'WHO 5 Momente · RKI/KRINKO Basishygiene · ISBAR & 6-R-Regel',
    detail:
      'Fachinhalte für Anatomie & Physiologie, Hygiene & Infektionsschutz, Pharmakologie/Infusionsrechnung sowie strukturierte Pflegeübergaben.',
  },
  {
    category: 'Figuren, Cover & Medien',
    title: 'BONE_31, Skoolz-Crew (Feuerzeug, Bud, Joint & Ratte) & Pflegias',
    detail:
      'Lokale Bild-, Icon- und Charakter-Assets der Skoolz-OS-Oberfläche inkl. Watch-Sticker und BONE_31-Hauptschule-Szene.',
  },
  {
    category: 'KI-Funktionen & Sprache',
    title: 'Gemini API (Tutor, Scanner, Lernkarten, Präsentationen & TTS)',
    detail:
      'Serverseitige KI-Auswertung mit automatischem Browser-Sprachsynthese-Fallback.',
  },
] as const;

export const INITIAL_USER: UserProfile = {
  name: 'Alex',
  email: 'alex.schule@skoolz.local',
  role: 'Schüler',
  className: 'PFA-Oberstufe 2B (CE-Kurs)',
};

export const INITIAL_SUBJECTS: SubjectFolder[] = [
  {
    id: 'subj-anatomie',
    name: 'CE 02 · Anatomie & Physiologie',
    ceReihe: '2er-Reihe',
    color: '#0F766E',
    teacher: 'Fr. Dr. Weber',
    room: 'R-204',
  },
  {
    id: 'subj-pharma',
    name: 'CE 04 · Pharmakologie & Arznei',
    ceReihe: '3er-Reihe',
    color: '#0284C7',
    teacher: 'Hr. Prof. Meyer',
    room: 'Lab-102',
  },
  {
    id: 'subj-hygiene',
    name: 'CE 03 · Hygiene & Krankenpflege',
    ceReihe: '4er-Reihe',
    color: '#15803D',
    teacher: 'Fr. Becker',
    room: 'Pra-118',
  },
  {
    id: 'subj-allgemein',
    name: 'CE 01 · Ausbildungsstart & ISBAR',
    ceReihe: '5er-Reihe',
    color: '#7C3AED',
    teacher: 'Hr. Klein',
    room: 'R-301',
  },
];

export const INITIAL_DOCUMENTS: StudyDocument[] = [
  {
    id: 'doc-herz-1',
    subjectId: 'subj-anatomie',
    title: 'Herz-Kreislauf & Blutdruckregulation',
    kind: 'notiz',
    ceReihe: '2er-Reihe',
    pageRef: 'S. 14',
    updatedAt: 'Heute, 08:25',
    content:
      'Das menschliche Herz schlägt ca. 60–80 Mal pro Minute.\n\nSystole: Kontraktionsphase (Austreibungsphase).\nDiastole: Entspannungs- und Füllungsphase.\n\nReizleitungssystem: Sinusknoten (Schrittmacher) → AV-Knoten → His-Bündel → Tawara-Schenkel → Purkinje-Fasern.\nNormalwert Blutdruck Erwachsener: ca. 120/80 mmHg.',
    highlights: [
      { id: 'hl-1', phrase: 'Sinusknoten', color: 'gelb' },
      { id: 'hl-2', phrase: '120/80 mmHg', color: 'mint' },
    ],
  },
  {
    id: 'doc-spick-1',
    subjectId: 'subj-anatomie',
    title: 'Kurz-Spicker: Vitalwerte & Normbereiche',
    kind: 'spickzettel',
    ceReihe: '2er-Reihe',
    pageRef: 'Watch-Sync',
    updatedAt: 'Heute, 08:40',
    content:
      'Puls Erwachsener: 60–80/min\nAtemfrequenz: 12–16/min\nRR optimal: 120/80 mmHg\nTemperatur: 36,5–37,4 °C (ab 38,1 °C Fieber)\nSpO2: 95–100 %\nBZ nüchtern: 70–100 mg/dl (3,9–5,5 mmol/l)',
  },
  {
    id: 'doc-pharma-1',
    subjectId: 'subj-pharma',
    title: '5-R-Regel & Infusionstropfen',
    kind: 'arbeitsblatt',
    ceReihe: '3er-Reihe',
    pageRef: 'AB-07',
    updatedAt: 'Gestern, 14:10',
    content:
      'Die 6-R-Regel der Medikamentengabe:\n1. Richtiger Patient\n2. Richtiges Medikament\n3. Richtige Dosierung\n4. Richtige Zeit\n5. Richtige Applikationsform\n6. Richtige Dokumentation\n\nInfusionsformel:\nTropfen/min = (Volumen in ml × 20) / (Stunden × 60).',
  },
  {
    id: 'doc-spick-2',
    subjectId: 'subj-pharma',
    title: 'Formel-Spicker: Tropfgeschwindigkeit',
    kind: 'spickzettel',
    ceReihe: '3er-Reihe',
    pageRef: 'Watch-Sync',
    updatedAt: 'Gestern, 16:05',
    content:
      'Merksatz Infusionsrechner:\n1 ml Standardlösung = 20 Tropfen\nml/h = Gesamtvolumen : Stunden\nTropfen/min = (ml × 20) : Minuten\nBei 500 ml / 4 h = 125 ml/h ≈ 42 Tr/min.',
  },
  {
    id: 'doc-hygiene-1',
    subjectId: 'subj-hygiene',
    title: '5 Indikationen der Händedesinfektion',
    kind: 'schulbuchseite',
    ceReihe: '4er-Reihe',
    pageRef: 'Buch S. 42',
    updatedAt: 'Vorgestern',
    content:
      'WHO-Modell zur hygienischen Händedesinfektion (30 Sekunden Einwirkzeit, 3–5 ml):\n1. Vor Patientenkontakt\n2. Vor aseptischen Tätigkeiten\n3. Nach Kontakt mit potenziell infektiösen Materialien\n4. Nach Patientenkontakt\n5. Nach Kontakt mit der unmittelbaren Patientenumgebung.',
  },
  {
    id: 'doc-allgemein-1',
    subjectId: 'subj-allgemein',
    title: 'Übergabebericht sauber formulieren',
    kind: 'email',
    ceReihe: '5er-Reihe',
    pageRef: 'Vorlage',
    updatedAt: 'Montag',
    content:
      'Struktur nach ISBAR:\n- Identification (Wer & Station)\n- Situation (Aktueller Zustand)\n- Background (Vorerkrankungen / Aufnahmegrund)\n- Assessment (Vitalzeichen & Beobachtung)\n- Recommendation (Nächste Schritte / ärztliche Rücksprache).',
  },
];

export const INITIAL_PFLEGIAS_BOOKS: PflegiasBook[] = [
  {
    id: 'book-anatomie',
    title: 'Anatomie & Pflegepraxis',
    subtitle: 'Fokus Herz-Kreislauf-System & Organfunktionen',
    subjectId: 'subj-anatomie',
    ceReihe: '2er-Reihe',
    coverSrc: PFLEGIAS_ANATOMY_COVER,
    accentHex: '#0F766E',
    chapters: [
      {
        id: 'ch-ana-1',
        title: 'Kapitel 1: Herzkammern & Klappenapparat',
        pages: 'S. 12–28',
        summary: 'Segelklappen (Trikuspidal-/Mitralklappe) vs. Taschenklappen.',
        studyContent:
          'Ventilebene des Herzens:\nRechter Vorhof → Trikuspidalklappe → Rechter Ventrikel → Pulmonalklappe → Lungenarterie.\nLinker Vorhof → Mitralklappe → Linker Ventrikel → Aortenklappe → Körperkreislauf (Aorta).\n\nMerke für die Praxis: Herzgeräusche entstehen häufig an verengten (Stenose) oder undichten (Insuffizienz) Klappen.',
      },
      {
        id: 'ch-ana-2',
        title: 'Kapitel 2: Atmung & Gasaustausch',
        pages: 'S. 34–51',
        summary: 'Alveoläre Diffusion, Sauerstoffbindung an Hämoglobin.',
        studyContent:
          'Äußere Atmung in den Alveolen (Diffusion von O2 ins Blut und CO2 in die Ausatemluft). Atemantrieb vorwiegend über CO2-Partialdruck im arteriellen Blut.\n\nAtembeobachtung in der Pflege: Frequenz (12–16/min), Tiefe, Rhythmus (z. B. Cheyne-Stokes) und Atemgeräusche dokumentieren.',
      },
      {
        id: 'ch-ana-3',
        title: 'Kapitel 3: Blutdruckregulation & Vitalzeichen',
        pages: 'S. 52–68',
        summary: 'Systole, Diastole, Barorezeptoren und Normbereiche.',
        studyContent:
          'Optimaler Blutdruck Erwachsener: < 120 / 80 mmHg.\nKurzfristige Regulation: Barorezeptoren im Aortenbogen und Karotissinus melden Druckänderungen ans Kreislaufzentrum.\nLangfristige Regulation: Niere über das Renin-Angiotensin-Aldosteron-System (RAAS).',
      },
    ],
  },
  {
    id: 'book-pharma',
    title: 'Klinische Pharmakologie',
    subtitle: 'Prinzipien, Mechanismen, Therapie & Dosierung',
    subjectId: 'subj-pharma',
    ceReihe: '3er-Reihe',
    coverSrc: PFLEGIAS_PHARMA_COVER,
    accentHex: '#0284C7',
    chapters: [
      {
        id: 'ch-pha-1',
        title: 'Kapitel 1: Pharmakokinetik (LADME)',
        pages: 'S. 18–39',
        summary: 'Liberation, Absorption, Distribution, Metabolismus, Exkretion.',
        studyContent:
          'First-Pass-Effekt: Oral eingenommene Wirkstoffe passieren über die Pfortader zuerst die Leber und können dort teilweise abgebaut werden. Intravenöse Gabe umgeht den First-Pass-Effekt (Bioverfügbarkeit 100 %).',
      },
      {
        id: 'ch-pha-2',
        title: 'Kapitel 2: Die 6-R-Regel & Richten',
        pages: 'S. 40–54',
        summary: 'Sicheres Vorbereiten und Verabreichen von Arzneimitteln.',
        studyContent:
          'Vier-Augen-Prinzip bei Hochrisikomedikamenten (Insulin, Antikoagulantien, BTM).\n1. Richtiger Patient · 2. Richtiges Medikament · 3. Richtige Dosierung · 4. Richtige Zeit · 5. Richtige Applikationsform · 6. Richtige Dokumentation.',
      },
      {
        id: 'ch-pha-3',
        title: 'Kapitel 3: Infusionsrechnung & Tropfen',
        pages: 'S. 55–72',
        summary: 'Standardbesteck (20 Tr./ml) vs. Blut- und Mikrotropfbesteck.',
        studyContent:
          'Standardformel:\nTropfen/min = (Volumen in ml × Tropffaktor) / Laufzeit in Minuten.\n\nBeispiel: 500 ml NaCl 0,9 % über 4 Stunden (240 min) mit Faktor 20 → (500 × 20) / 240 = 41,7 ≈ 42 Tropfen/min.',
      },
    ],
  },
  {
    id: 'book-hygiene',
    title: 'Hygiene & Krankenpflege',
    subtitle: 'Standardhygiene, Prävention & Wundversorgung',
    subjectId: 'subj-hygiene',
    ceReihe: '4er-Reihe',
    coverSrc: PFLEGIAS_HYGIENE_COVER,
    accentHex: '#15803D',
    chapters: [
      {
        id: 'ch-hyg-1',
        title: 'Kapitel 1: Basishygiene & Händedesinfektion',
        pages: 'S. 8–24',
        summary: 'Einwirkzeiten, Benetzungslücken vermeiden (Daumen & Fingerkuppen).',
        studyContent:
          'Schmuckverbot an Händen und Unterarmen! Desinfektionsmittel auf trockene Hände geben, mindestens 30 Sekunden feucht halten. Besonders häufig vergessen: Daumen, Fingerkuppen, Nagelfalz und Fingerzwischenräume.',
      },
      {
        id: 'ch-hyg-2',
        title: 'Kapitel 2: WHO 5 Momente der Händehygiene',
        pages: 'S. 25–39',
        summary: 'Infektionsketten konsequent am Patientenbett unterbrechen.',
        studyContent:
          '1. VOR Patientenkontakt\n2. VOR aseptischen Tätigkeiten (z. B. Verbandswechsel, i.v.-Gabe)\n3. NACH Kontakt mit potenziell infektiösen Materialien\n4. NACH Patientenkontakt\n5. NACH Kontakt mit der unmittelbaren Patientenumgebung.',
      },
      {
        id: 'ch-hyg-3',
        title: 'Kapitel 3: PSA & Aseptischer Verbandwechsel',
        pages: 'S. 40–58',
        summary: 'Reihenfolge beim An- und Ablegen von Schutzkleidung (RKI/KRINKO).',
        studyContent:
          'Anlegen: Händedesinfektion → Schutzkittel → MNS/FFP2 → Schutzbrille → Handschuhe.\nAblegen (Kontamination vermeiden!): Handschuhe → Händedesinfektion → Schutzbrille → Schutzkittel → MNS → abschließende Händedesinfektion.',
      },
    ],
  },
];

export const INITIAL_PLANNER: PlannerEntry[] = [
  {
    id: 'pl-1',
    day: 'Montag',
    timeRange: '08:00–09:30',
    subject: 'CE 02 · Anatomie & Physiologie',
    room: 'R-204',
    teacher: 'Fr. Dr. Weber',
    ceReihe: '2er-Reihe',
    completed: false,
  },
  {
    id: 'pl-2',
    day: 'Montag',
    timeRange: '09:45–11:15',
    subject: 'CE 04 · Pharmakologie & Arznei',
    room: 'Lab-102',
    teacher: 'Hr. Prof. Meyer',
    ceReihe: '3er-Reihe',
    completed: false,
  },
  {
    id: 'pl-3',
    day: 'Dienstag',
    timeRange: '08:00–09:30',
    subject: 'CE 03 · Hygiene & Krankenpflege',
    room: 'Pra-118',
    teacher: 'Fr. Becker',
    ceReihe: '4er-Reihe',
    completed: true,
  },
  {
    id: 'pl-4',
    day: 'Mittwoch',
    timeRange: '10:00–11:30',
    subject: 'CE 01 · Ausbildungsstart & ISBAR',
    room: 'R-301',
    teacher: 'Hr. Klein',
    ceReihe: '5er-Reihe',
    completed: false,
  },
];

export const INITIAL_FLASHCARDS: FlashcardItem[] = [
  {
    id: 'fc-1',
    subject: 'CE 02 · Anatomie & Physiologie',
    front: 'Welcher Teil des Reizleitungssystems gibt beim gesunden Herzen den Grundtakt vor?',
    back: 'Der Sinusknoten im rechten Vorhof (ca. 60–80 Erregungen/Min).',
    mastered: true,
  },
  {
    id: 'fc-2',
    subject: 'CE 04 · Pharmakologie & Arznei',
    front: 'Wie viele Tropfen entsprechen bei einer Standard-Infusion genau 1 Milliliter?',
    back: '20 Tropfen pro Milliliter.',
    mastered: false,
  },
  {
    id: 'fc-3',
    subject: 'CE 03 · Hygiene & Krankenpflege',
    front: 'Wie lange beträgt die Einwirkzeit für eine routinemäßige hygienische Händedesinfektion?',
    back: 'Mindestens 30 Sekunden (Herstellerangabe beachten; Hände durchgehend benetzt).',
    mastered: false,
  },
];

export const INITIAL_TASKS: StudyTask[] = [
  {
    id: 'task-1',
    subject: 'CE 02 · Anatomie & Physiologie',
    title: 'Arbeitsblatt Reizleitungssystem beschriften & hochladen',
    dueDate: 'Morgen',
    done: false,
  },
  {
    id: 'task-2',
    subject: 'CE 04 · Pharmakologie & Arznei',
    title: '5 Infusionsbeispiele im Rechner nachprüfen',
    dueDate: 'Freitag',
    done: false,
  },
  {
    id: 'task-3',
    subject: 'CE 03 · Hygiene & Krankenpflege',
    title: 'WHO-Indikationen für Test wiederholen',
    dueDate: 'Erledigt',
    done: true,
  },
];

export const INITIAL_APPS: OsAppItem[] = [
  {
    id: 'app-ordner',
    name: 'CE-Schulordner',
    category: 'Schule',
    url: '',
    allowedInSchoolMode: true,
    isSystemTool: true,
    actionTarget: { tab: 'workspace', section: 'folders' },
  },
  {
    id: 'app-dateien',
    name: 'Dateimanager',
    category: 'Werkzeug',
    url: '',
    allowedInSchoolMode: true,
    isSystemTool: true,
    actionTarget: { tab: 'workspace', section: 'files' },
  },
  {
    id: 'app-pflegias',
    name: 'Pflegias Bibliothek',
    category: 'Schule',
    url: '',
    allowedInSchoolMode: true,
    isSystemTool: true,
    actionTarget: { tab: 'workspace', section: 'pflegias' },
  },
  {
    id: 'app-ki',
    name: 'KI-Lernstudio',
    category: 'Schule',
    url: '',
    allowedInSchoolMode: true,
    isSystemTool: true,
    actionTarget: { tab: 'workspace', section: 'learning' },
  },
  {
    id: 'app-planer',
    name: 'Stundenplan & Planer',
    category: 'Schule',
    url: '',
    allowedInSchoolMode: true,
    isSystemTool: true,
    actionTarget: { tab: 'workspace', section: 'planner' },
  },
  {
    id: 'app-rechner',
    name: 'Dosis- & Rechner',
    category: 'Werkzeug',
    url: '',
    allowedInSchoolMode: true,
    isSystemTool: true,
    actionTarget: { tab: 'workspace', section: 'calculator' },
  },
  {
    id: 'app-companion',
    name: 'Handy & Watch Sync',
    category: 'Werkzeug',
    url: '',
    allowedInSchoolMode: true,
    isSystemTool: true,
    actionTarget: { tab: 'companion' },
  },
  {
    id: 'app-designs',
    name: '10 Designs',
    category: 'Werkzeug',
    url: '',
    allowedInSchoolMode: true,
    isSystemTool: true,
    actionTarget: { tab: 'designs' },
  },
  {
    id: 'app-freigaben',
    name: 'Freigaben & Rechte',
    category: 'Werkzeug',
    url: '',
    allowedInSchoolMode: true,
    isSystemTool: true,
    actionTarget: { tab: 'permissions' },
  },
  {
    id: 'app-tutorial',
    name: 'Crew-Tutorial',
    category: 'Schule',
    url: '',
    allowedInSchoolMode: true,
    isSystemTool: true,
    actionTarget: { tab: 'tutorial' },
  },
  {
    id: 'app-wikipedia',
    name: 'Wikipedia Wissen',
    category: 'Schule',
    url: 'https://de.wikipedia.org',
    allowedInSchoolMode: true,
  },
  {
    id: 'app-youtube',
    name: 'YouTube',
    category: 'Freizeit',
    url: 'https://www.youtube.com',
    allowedInSchoolMode: false,
  },
  {
    id: 'app-tiktok',
    name: 'TikTok',
    category: 'Freizeit',
    url: 'https://www.tiktok.com',
    allowedInSchoolMode: false,
  },
  {
    id: 'app-spotify',
    name: 'Spotify Web',
    category: 'Freizeit',
    url: 'https://open.spotify.com',
    allowedInSchoolMode: false,
  },
  {
    id: 'app-instagram',
    name: 'Instagram',
    category: 'Freizeit',
    url: 'https://www.instagram.com',
    allowedInSchoolMode: false,
  },
  {
    id: 'app-netflix',
    name: 'Netflix',
    category: 'Freizeit',
    url: 'https://www.netflix.com',
    allowedInSchoolMode: false,
  },
];

export const INITIAL_FUNCTIONS: OsFunctionToggle[] = [
  {
    key: 'wifi',
    label: 'WLAN & KI-Suche',
    description: 'Steuert Internetzugang für Scanner, KI-Tutor und Präsentations-Generator.',
    allowedInSchoolMode: true,
  },
  {
    key: 'bluetooth',
    label: 'Bluetooth (Handy & Watch)',
    description: 'Verbindet Smartphone-PDF-Scanner und Galaxy Watch Spicker-Sync.',
    allowedInSchoolMode: true,
  },
  {
    key: 'notifications',
    label: 'Mitteilungen & Banner',
    description: 'Pop-up-Hinweise und Töne während des Unterrichts.',
    allowedInSchoolMode: false,
  },
  {
    key: 'camera',
    label: 'Dokumenten-Kamera',
    description: 'Arbeitsblätter und Buchseiten abfotografieren.',
    allowedInSchoolMode: true,
  },
  {
    key: 'multitasking',
    label: 'Splitscreen-Ansicht',
    description: 'Ordner und Fachbuch / KI-Tutor nebeneinander darstellen.',
    allowedInSchoolMode: true,
  },
  {
    key: 'mic',
    label: 'Mikrofon & Sprachausgabe',
    description: 'Für Tutorial-Audio und Diktatfunktionen.',
    allowedInSchoolMode: true,
  },
];

export const INITIAL_FILES: OsFileItem[] = [
  {
    id: 'file-1',
    name: 'Herz_Kreislauf_Notiz.pdf',
    folder: 'SchulOrdner/CE 02 · Anatomie & Physiologie',
    mimeType: 'application/pdf',
    sizeLabel: '142 KB (PDF)',
    content: 'Zusammenfassung Systole, Diastole und Reizleitungssystem.',
    updatedAt: 'Heute, 08:25',
    subjectId: 'subj-anatomie',
  },
  {
    id: 'file-2',
    name: 'Vitalwerte_Spickzettel.txt',
    folder: 'SchulOrdner/CE 02 · Anatomie & Physiologie',
    mimeType: 'text/plain',
    sizeLabel: '4 KB (TXT)',
    content: 'Puls 60-80, RR 120/80, AF 12-16, SpO2 95-100%.',
    updatedAt: 'Heute, 08:40',
    subjectId: 'subj-anatomie',
  },
  {
    id: 'file-3',
    name: 'AB07_Infusionstropfen.pdf',
    folder: 'SchulOrdner/CE 04 · Pharmakologie & Arznei',
    mimeType: 'application/pdf',
    sizeLabel: '310 KB (PDF)',
    content: 'Berechnung der Tropfgeschwindigkeit mit Faktor 20 Tropfen/ml.',
    updatedAt: 'Gestern, 14:10',
    subjectId: 'subj-pharma',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Nächste Stunde: CE 02 · Anatomie & Physiologie',
    body: '08:00 Uhr in Raum R-204 bei Fr. Dr. Weber.',
    timeLabel: 'Vor 10 Min',
    category: 'Unterricht',
    read: false,
  },
  {
    id: 'notif-2',
    title: 'Watch & Phone gekoppelt',
    body: '2 Spickzettel und 3 Lernkarten sind bereit für die Galaxy Watch.',
    timeLabel: 'Gerade eben',
    category: 'Sync',
    read: false,
  },
];

export const INITIAL_WHATSAPP_CHATS: WhatsAppChatItem[] = [
  {
    id: 'wa-mama',
    contactName: 'Mama',
    groupLabel: 'Familie',
    lastMessage: 'Denk nachher bitte an dein Tablet-Ladegerät.',
    timeLabel: '08:14',
    unreadCount: 1,
    allowedInSchoolMode: true,
    messages: [
      {
        id: 'wa-m1',
        sender: 'them',
        text: 'Guten Morgen! Denk nachher bitte an dein Tablet-Ladegerät.',
        timeLabel: '08:14',
      },
    ],
  },
  {
    id: 'wa-kurs',
    contactName: 'Pflege-Kurs PB 25/A',
    groupLabel: 'Schulgruppe',
    lastMessage: 'Frau Weber hat die CE 02 Folien hochgeladen.',
    timeLabel: '09:05',
    unreadCount: 2,
    allowedInSchoolMode: true,
    messages: [
      {
        id: 'wa-k1',
        sender: 'them',
        text: 'Info: Raumwechsel ab 11:30 Uhr in Raum A 2.14.',
        timeLabel: '08:52',
      },
      {
        id: 'wa-k2',
        sender: 'them',
        text: 'Frau Weber hat die CE 02 Folien hochgeladen.',
        timeLabel: '09:05',
      },
    ],
  },
  {
    id: 'wa-lerngruppe',
    contactName: 'Lerngruppe Anatomie',
    groupLabel: 'Lernen',
    lastMessage: 'Wollen wir um 15:30 noch Karteikarten durchgehen?',
    timeLabel: '09:22',
    unreadCount: 1,
    allowedInSchoolMode: false,
    messages: [
      {
        id: 'wa-l1',
        sender: 'them',
        text: 'Wollen wir um 15:30 noch Karteikarten durchgehen?',
        timeLabel: '09:22',
      },
    ],
  },
  {
    id: 'wa-lukas',
    contactName: 'Lukas',
    groupLabel: 'Freizeit',
    lastMessage: 'Kommst du heute Abend noch online?',
    timeLabel: '09:40',
    unreadCount: 3,
    allowedInSchoolMode: false,
    messages: [
      {
        id: 'wa-f1',
        sender: 'them',
        text: 'Kommst du heute Abend noch online?',
        timeLabel: '09:40',
      },
    ],
  },
];

export const WATCH_STICKERS: WatchSticker[] = [
  {
    id: 'ratte',
    label: 'Ratte',
    tagline: 'Watch-Spicker aktiv',
    accentHex: '#DB2777',
    imageSrc: RATTE_3D_IMAGE,
    cropPosition: '50% 24%',
  },
  {
    id: 'feuerzeug',
    label: 'Feuerzeug',
    tagline: 'Scanner & KI-Funk',
    accentHex: '#0284C7',
    imageSrc: STICKER_FEUERZEUG_IMAGE,
    cropPosition: '50% 38%',
  },
  {
    id: 'bud',
    label: 'Bud',
    tagline: 'CE-Ordner-Profi',
    accentHex: '#15803D',
    imageSrc: STICKER_BUD_IMAGE,
    cropPosition: '50% 42%',
  },
  {
    id: 'joint',
    label: 'Joint',
    tagline: 'Schulmodus-Chill',
    accentHex: '#D97706',
    imageSrc: STICKER_JOINT_IMAGE,
    cropPosition: '50% 40%',
  },
  {
    id: 'bone31',
    label: 'BONE_31',
    tagline: 'Hauptschule Boss',
    accentHex: '#65A30D',
    imageSrc: BONE31_ICON_IMAGE,
    cropPosition: '50% 26%',
  },
  {
    id: 'none',
    label: 'Ohne',
    tagline: 'Minimal-Zifferblatt',
    accentHex: '#71717A',
  },
];

export const SKOOLZ_TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'tut-intro',
    speaker: 'Team Skoolz',
    roleSubtitle: 'Begrüßung · BONE_31 & Crew',
    spotlightIndex: -1,
    accentHex: '#0F766E',
    voiceName: 'Kore',
    voiceStyle: 'Freundlich, klar und motivierend',
    pitch: 1.0,
    rate: 1.0,
    sentences: [
      'Willkommen bei Skoolz OS im neuen hellen Pearl-Design ohne dunkles Blau!',
      'Wir zeigen dir kurz den digitalen CE-Schulordner, den Handy-PDF-Scanner, unsere Watch und den KI-Tutor.',
      'Feuerzeug, Bud, Joint und Ratte erklären dir jetzt der Reihe nach ihren Bereich.',
    ],
    text: 'Willkommen bei Skoolz OS im neuen hellen Pearl-Design ohne dunkles Blau! Wir zeigen dir kurz den digitalen CE-Schulordner, den Handy-PDF-Scanner, unsere Watch und den KI-Tutor. Feuerzeug, Bud, Joint und Ratte erklären dir jetzt der Reihe nach ihren Bereich.',
  },
  {
    id: 'tut-feuerzeug',
    speaker: 'Feuerzeug',
    roleSubtitle: 'KI-Tutor, Arbeitsblatt-Scanner & PowerPoint',
    spotlightIndex: 0,
    accentHex: '#0284C7',
    voiceName: 'Fenrir',
    voiceStyle: 'Cool, energiegeladen und fokussiert',
    pitch: 1.02,
    rate: 1.02,
    sentences: [
      'Ich bin Feuerzeug — bei mir zündest du Scanner, PowerPoint-Generator und Gemini KI!',
      'Fotografiere Arbeitsblätter ab, lass dir Lösungswege erklären oder exportiere fertige Referate als echte .pptx-Datei.',
      'Auch neue Lernkarten und Watch-Spicker entstehen per Klick direkt aus deinen Notizen.',
    ],
    text: 'Ich bin Feuerzeug — bei mir zündest du Scanner, PowerPoint-Generator und Gemini KI! Fotografiere Arbeitsblätter ab, lass dir Lösungswege erklären oder exportiere fertige Referate als echte .pptx-Datei. Auch neue Lernkarten und Watch-Spicker entstehen per Klick direkt aus deinen Notizen.',
  },
  {
    id: 'tut-bud',
    speaker: 'Bud',
    roleSubtitle: 'Klassischer CE-Schulordner, Pflegias & Dateien',
    spotlightIndex: 1,
    accentHex: '#15803D',
    voiceName: 'Charon',
    voiceStyle: 'Ruhig, entspannt und top sortiert',
    pitch: 0.94,
    rate: 0.97,
    sentences: [
      'Hier ist Bud — bei mir liegen deine Fächer ordentlich sortiert nach dem CE-System.',
      'Du kannst Seiten umblättern, Sätze farbig markieren, Spickzettel anlegen und im Dateimanager als PDF sichern.',
      'Und über Splitscreen öffnest du dein Pflegias-Fachbuch direkt neben deiner Mitschrift.',
    ],
    text: 'Hier ist Bud — bei mir liegen deine Fächer ordentlich sortiert nach dem CE-System. Du kannst Seiten umblättern, Sätze farbig markieren, Spickzettel anlegen und im Dateimanager als PDF sichern. Und über Splitscreen öffnest du dein Pflegias-Fachbuch direkt neben deiner Mitschrift.',
  },
  {
    id: 'tut-joint',
    speaker: 'Joint',
    roleSubtitle: 'Schulmodus, 6-stellige PIN & Kontrollzentrum',
    spotlightIndex: 2,
    accentHex: '#D97706',
    voiceName: 'Puck',
    voiceStyle: 'Lässig, wachsam und präzise',
    pitch: 0.98,
    rate: 1.0,
    sentences: [
      'Ich bin Joint und halte im Unterricht mit Schulmodus und PIN-Sperre alles sauber unter Kontrolle.',
      'Mit „Schulbeginn“ blockiere ich Freizeit-Apps wie YouTube oder TikTok und regle WLAN, Bluetooth und Kamera unter Freigaben.',
      'Im Kontrollzentrum stellst du Helligkeit, Lautstärke und das helle Pearl- oder neutrale Dark-Design ein.',
    ],
    text: 'Ich bin Joint und halte im Unterricht mit Schulmodus und PIN-Sperre alles sauber unter Kontrolle. Mit „Schulbeginn“ blockiere ich Freizeit-Apps wie YouTube oder TikTok und regle WLAN, Bluetooth und Kamera unter Freigaben. Im Kontrollzentrum stellst du Helligkeit, Lautstärke und das helle Pearl- oder neutrale Dark-Design ein.',
  },
  {
    id: 'tut-ratte',
    speaker: 'Ratte',
    roleSubtitle: 'Handy-PDFs, Watch-Sticker & „Jetzt schummeln“',
    spotlightIndex: 3,
    accentHex: '#DB2777',
    voiceName: 'Leda',
    voiceStyle: 'Frech, blitzschnell und hilfsbereit',
    pitch: 1.08,
    rate: 1.04,
    sentences: [
      'Yo, ich bin Ratte — Handy-Begleiter und Smartwatch sind jetzt komplett mit deinem Ordner verknüpft!',
      'Scanne Blätter als echtes PDF vom Handy, wähle deinen Charakter-Sticker fürs Zifferblatt oder starte meinen „Jetzt schummeln“-Spicker.',
      'Ein Tap auf die Tarn-Ansicht oder die Uhrzeit versteckt deinen Spickzettel sofort hinter dem Stundenplan!',
    ],
    text: 'Yo, ich bin Ratte — Handy-Begleiter und Smartwatch sind jetzt komplett mit deinem Ordner verknüpft! Scanne Blätter als echtes PDF vom Handy, wähle deinen Charakter-Sticker fürs Zifferblatt oder starte meinen „Jetzt schummeln“-Spicker. Ein Tap auf die Tarn-Ansicht oder die Uhrzeit versteckt deinen Spickzettel sofort hinter dem Stundenplan!',
  },
];
