// functions/api/students.js
// API quản lý học sinh dùng cho trang ADMIN: GET (lấy danh sách), POST (sửa thông tin), DELETE (xoá)
// Dữ liệu lưu trong KV với key dạng "student:<key>"
// Lưu ý: endpoint này KHÔNG dùng để đăng ký/đăng nhập (xem auth-student.js cho việc đó)

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

export async function onRequestGet(context) {
  const { env } = context;
  const list = await env.QUIZ_KV.list({ prefix: "student:" });
  const students = [];
  for (const key of list.keys) {
    const value = await env.QUIZ_KV.get(key.name);
    if (value) {
      const record = JSON.parse(value);
      // Không trả mật khẩu thật về client trong danh sách, chỉ báo có/không
      students.push({
        key: key.name,
        school: record.school,
        fullname: record.fullname,
        className: record.className,
        bestScore: typeof record.bestScore === "number" ? record.bestScore : null,
        createdAt: record.createdAt || null,
      });
    }
  }
  return jsonResponse({ students });
}

// Sửa thông tin học sinh (họ tên, lớp, và đặt lại mật khẩu nếu có truyền lên)
export async function onRequestPost(context) {
  const { env, request } = context;
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ error: "Dữ liệu gửi lên không hợp lệ." }, 400);
  }

  const key = body.key;
  if (!key) {
    return jsonResponse({ error: "Thiếu khoá định danh học sinh." }, 400);
  }

  const existingRaw = await env.QUIZ_KV.get(key);
  if (!existingRaw) {
    return jsonResponse({ error: "Không tìm thấy học sinh." }, 404);
  }
  const existing = JSON.parse(existingRaw);

  const fullname = (body.fullname || "").trim();
  const className = (body.className || "").trim();
  if (!fullname || !className) {
    return jsonResponse({ error: "Vui lòng điền đầy đủ họ tên và lớp." }, 400);
  }
  if (body.password && body.password.length < 4) {
    return jsonResponse({ error: "Mật khẩu mới phải có ít nhất 4 ký tự." }, 400);
  }

  const updated = Object.assign({}, existing, {
    fullname,
    className,
  });
  if (body.password) {
    updated.password = body.password;
  }

  await env.QUIZ_KV.put(key, JSON.stringify(updated));
  return jsonResponse({ success: true });
}

export async function onRequestDelete(context) {
  const { env, request } = context;
  const url = new URL(request.url);
  const key = url.searchParams.get("key");
  if (!key) {
    return jsonResponse({ error: "Thiếu khoá định danh học sinh." }, 400);
  }
  await env.QUIZ_KV.delete(key);
  return jsonResponse({ deleted: true });
}
