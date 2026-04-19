export interface ParsedTask {
  title: string;
  date: string;
  day: string;
  time: string;
  duration_estimate: string;
  priority: "Low" | "Medium" | "High";
}

export async function parseTask(input: string, currentTime: string): Promise<ParsedTask | null> {
  const now = new Date(currentTime);
  
  // Very basic local parsing logic
  let title = input;
  let time = "10:00 AM";
  let duration = "30m";
  let date = now.toISOString().split('T')[0];
  let day = now.toLocaleDateString([], { weekday: 'long' });

  // Try to find a time (e.g., 5pm, 17:00, 5:30)
  const timeMatch = input.match(/(\d{1,2}(?::\d{2})?\s*(?:am|pm|AM|PM))/i);
  if (timeMatch) {
    time = timeMatch[1].toUpperCase();
    title = title.replace(timeMatch[0], "").trim();
  }

  // Try to find duration (e.g., 1h, 30m)
  const durationMatch = input.match(/(\d+)\s*(?:m|min|h|hour|hr)s?/i);
  if (durationMatch) {
    duration = durationMatch[0];
    title = title.replace(durationMatch[0], "").trim();
  }

  return {
    title: title.charAt(0).toUpperCase() + title.slice(1) || "New Task",
    date,
    day,
    time,
    duration_estimate: duration,
    priority: "Medium"
  };
}
