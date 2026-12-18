// Parses an admin API request body as a JSON object. Returns `{ error }` with
// a user-facing message when the body is missing, malformed, or not an object.
export async function readJsonObject(request) {
  let body;

  try {
    body = await request.json();
  } catch {
    return { error: 'Invalid JSON body.' };
  }

  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { error: 'Invalid request body.' };
  }

  return { body };
}
