// functions/api/schools.js
// API quản lý trường: GET (lấy danh sách), POST (thêm/sửa), DELETE (xoá)
// Dữ liệu lưu trong KV với key dạng "school:<id>"

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function normalizeId(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

export async function onRequestGet(context) {
  const { env } = context;
  const list = await env.QUIZ_KV.list({ prefix: "school:" });
  const schools = [];
  for (const key of list.keys) {
    const value = await env.QUIZ_KV.get(key.name);
    if (value) schools.push(JSON.parse(value));
  }
  schools.sort((a, b) => a.name.localeCompare(b.name, "vi"));
  return jsonResponse({ schools });
}

export async function onRequestPost(context) {
  const { env, request } = context;
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ error: "Dữ liệu gửi lên không hợp lệ." }, 400);
  }

  const name = (body.name || "").trim();
  if (!name) {
    return jsonResponse({ error: "Vui lòng nhập tên trường." }, 400);
  }

  // Nếu có id truyền lên -> đang sửa trường đã tồn tại
  if (body.id) {
    const existingRaw = await env.QUIZ_KV.get("school:" + body.id);
    if (!existingRaw) {
      return jsonResponse({ error: "Không tìm thấy trường để sửa." }, 404);
    }
    const updated = { id: body.id, name };
    await env.QUIZ_KV.put("school:" + body.id, JSON.stringify(updated));
    return jsonResponse({ school: updated });
  }

  // Thêm trường mới
  const id = normalizeId(name);
  if (!id) {
    return jsonResponse({ error: "Tên trường không hợp lệ." }, 400);
  }
  const existingRaw = await env.QUIZ_KV.get("school:" + id);
  if (existingRaw) {
    return jsonResponse({ error: "Trường này đã tồn tại." }, 409);
  }
  const newSchool = { id, name };
  await env.QUIZ_KV.put("school:" + id, JSON.stringify(newSchool));
  return jsonResponse({ school: newSchool }, 201);
}

export async function onRequestDelete(context) {
  const { env, request } = context;
  const url = new URL(request.url);
  const id = url.searchParams.get("id");
  if (!id) {
    return jsonResponse({ error: "Thiếu mã trường cần xoá." }, 400);
  }
  await env.QUIZ_KV.delete("school:" + id);
  return jsonResponse({ deleted: true });
}
