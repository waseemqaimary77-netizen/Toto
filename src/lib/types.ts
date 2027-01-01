export type ID = string;
export type Status = 'new' | 'doing' | 'done' | 'later';
export interface Task { id: ID; title: string; details?: string; priority: 'high' | 'mid' | 'low'; date: string; time?: string; category: string; status: Status; repeat: 'none' | 'daily' | 'weekly' | 'monthly'; occ?: Record<string, Status>; skip?: string[] }
export interface Ev { id: ID; title: string; date: string; time?: string; kind: string; yearly?: string; taskId?: ID; notes?: string }
export interface Water { id: ID; date: string; time: string; ml: number }
export interface Meal { id: ID; date: string; type: string; name: string; qty?: string; kcal: number; protein?: number; carbs?: number; fat?: number }
export interface Txn { id: ID; kind: 'expense' | 'income'; amount: number; category: string; desc?: string; date: string }
export interface Step { id: ID; text: string; done: boolean; month?: string; week?: string }
export interface Stage { id: ID; title: string; steps: Step[] }
export interface Goal { id: ID; title: string; why?: string; category: string; deadline?: string; phrase?: string; imageId?: ID; done: boolean; stages: Stage[] }
export interface Habit { id: ID; name: string; icon: string; color: string; days: number[]; mode: 'daily' | 'weekly'; target: number; log: Record<string, number> }
export interface Journal { id: ID; date: string; mood: string; text?: string; best?: string; g1?: string; g2?: string; g3?: string; improve?: string; images: ID[] }
export interface Sleep { id: ID; date: string; bed: string; wake: string }
export interface Book { id: ID; title: string; author?: string; pages: number; start?: string; end?: string; log: Record<string, number> }
export interface Course { id: ID; title: string; kind: string; targetHours?: number; log: Record<string, number> }
export interface Reminder { id: ID; type: string; title: string; time: string; days: number[]; on: boolean }
export interface Settings { theme: 'light' | 'dark'; accent: string; currency: string; water: number; cup: number; kcal: number; sleep: number; pages: number; booksYear: number; tasbih: number; wird: number; budgets: Record<string, number>; saveMonth: number; saveYear: number; arrange: string[]; hidden: string[]; word: string }
export interface Data {
  settings: Settings; tasks: Task[]; events: Ev[]; water: Water[]; meals: Meal[]; txns: Txn[]; goals: Goal[]; habits: Habit[]; journal: Journal[]; sleep: Sleep[]; books: Book[]; courses: Course[]; reminders: Reminder[];
  prayers: Record<string, string[]>; adhkar: Record<string, string[]>; tasbih: Record<string, Record<string, number>>; wird: Record<string, number>; worshipGoals: { id: ID; title: string; done: boolean; doneDate?: string }[];
  dayNotes: Record<string, { note?: string; p1?: string; p2?: string; p3?: string }>; favorites: string[]; images: Record<ID, string>; photo: string;
}
