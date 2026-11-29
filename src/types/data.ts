export interface QuizOption {
  text: string;
  isCorrect: boolean;
  explanation: string;
}

export interface QuizData {
  title: string;
  prompt: string;
  options: QuizOption[];
}

export interface CodeBlockItem {
  code: string;
  output?: string;
}

export interface LessonTab {
  id: string;
  label: string;
  purpose?: string;
  theory: string;
  example: string;
  evidence: string;
  tableHeaders: string[];
  tableRows: string[][];
  codeBlocks: CodeBlockItem[];
  quiz: QuizData | null;
  notebook30s: string[];
}

export interface Lesson {
  id: string;
  phaseId: string;
  title: string;
  subtitle: string;
  modulesCovered: string;
  tabs: LessonTab[];
}

export interface Phase {
  id: string;
  name: string;
  badge: string;
  color: string;
}

export interface CurriculumData {
  phases: Phase[];
  lessons: Lesson[];
}

export interface InterviewAnswerLink {
  label: string;
  url: string;
}

export interface InterviewQuestion {
  id: string;
  question: string;
  topic: string;
  companies: string[];
  answers: InterviewAnswerLink[];
  professorHint?: string[];
}

export interface CapstoneProject {
  id: string;
  level: string;
  title: string;
  stack: string[];
  description: string;
  deliverables: string[];
}

export interface CodingDrill {
  id: string;
  title: string;
  companies: string[];
  difficulty: string;
}

export interface CapstoneDrillsData {
  capstones: CapstoneProject[];
  drills: CodingDrill[];
}
