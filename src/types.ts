export interface Task {
  id: string;
  title: string;
  date: string;
  day: string;
  time: string;
  duration: string;
  priority: "Low" | "Medium" | "High";
  completed: boolean;
  createdAt: number;
}
