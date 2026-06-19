// functions/api/submit-score.js
// API cập nhật điểm cho học sinh sau khi hoàn thành bài trắc nghiệm.
// Chỉ cập nhật nếu điểm mới CAO HƠN điểm cũ (giữ điểm tốt nhất).

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export async function onRequestPost(context) {
  const { env, request } = context;
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ error: "Dữ liệu gửi lên không hợp lệ." }, 400);
  }

  const { key, score } = body;
  if (!key || typeof score !== "number") {
    return jsonResponse({ error: "Thiếu khoá học sinh hoặc điểm số không hợp lệ." }, 400);
  }

  const existingRaw = await env.QUIZ_KV.get(key);
  if (!existingRaw) {
    return jsonResponse({ error: "Không tìm thấy học sinh." }, 404);
  }

  const existing = JSON.parse(existingRaw);
  const previousBest = typeof existing.bestScore === "number" ? existing.bestScore : -1;
  const newBest = Math.max(previousBest, score);

  existing.bestScore = newBest;
  existing.lastScore = score;
  existing.lastAttemptAt = new Date().toISOString();

  await env.QUIZ_KV.put(key, JSON.stringify(existing));
  return jsonResponse({ bestScore: newBest, updated: newBest === score && score > previousBest });
}
