// functions/api/leaderboard.js
// API trả về top học sinh có điểm cao nhất, kèm tên trường đã được tra cứu sẵn.

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export async function onRequestGet(context) {
  const { env } = context;

  // Lấy bản đồ tên trường
  const schoolList = await env.QUIZ_KV.list({ prefix: "school:" });
  const schoolMap = {};
  for (const key of schoolList.keys) {
    const value = await env.QUIZ_KV.get(key.name);
    if (value) {
      const rec = JSON.parse(value);
      schoolMap[rec.id] = rec.name;
    }
  }

  const studentList = await env.QUIZ_KV.list({ prefix: "student:" });
  const ranked = [];
  for (const key of studentList.keys) {
    const value = await env.QUIZ_KV.get(key.name);
    if (value) {
      const rec = JSON.parse(value);
      if (typeof rec.bestScore === "number") {
        ranked.push({
          fullname: rec.fullname,
          className: rec.className,
          school: rec.school,
          schoolName: schoolMap[rec.school] || rec.school,
          bestScore: rec.bestScore,
        });
      }
    }
  }

  ranked.sort((a, b) => b.bestScore - a.bestScore);

  return jsonResponse({ leaderboard: ranked.slice(0, 10) });
}
