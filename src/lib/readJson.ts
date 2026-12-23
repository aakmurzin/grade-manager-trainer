/** Body as JSON, or null when it is broken or longer than `max` characters. */
export async function readJson(req: Request, max: number): Promise<unknown> {
  const text = await req.text();
  if (text.length > max) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
