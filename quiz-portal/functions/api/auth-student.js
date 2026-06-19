// functions/api/auth-student.js
// API đăng ký / đăng nhập học sinh ở trang chủ.
// action: "register" -> tạo tài khoản mới
// action: "login"    -> kiểm tra mật khẩu

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" },
  });
}

function normalizeKey(str) {
  return str
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-|]/g, "");
}

export async function onRequestPost(context) {
  const { env, request } = context;
  let body;
  try {
    body = await request.json();
  } catch (e) {
    return jsonResponse({ error: "Dữ liệu gửi lên không hợp lệ." }, 400);
  }

  const { action, school, fullname, className, password } = body;

  if (!school || !fullname || !className || !password) {
    return jsonResponse({ error: "Vui lòng điền đầy đủ thông tin." }, 400);
  }
  if (password.length < 4) {
    return jsonResponse({ error: "Mật khẩu phải có ít nhất 4 ký tự." }, 400);
  }

  const accountKey =
    "student:" + normalizeKey(school + "|" + className.trim() + "|" + fullname.trim());

  const existingRaw = await env.QUIZ_KV.get(accountKey);

  if (action === "register") {
    if (existingRaw) {
      return jsonResponse(
        { error: "Tài khoản này đã tồn tại. Vui lòng chuyển sang Đăng nhập." },
        409
      );
    }
    const newAccount = {
      school,
      fullname: fullname.trim(),
      className: className.trim(),
      password,
      bestScore: null,
      createdAt: new Date().toISOString(),
    };
    await env.QUIZ_KV.put(accountKey, JSON.stringify(newAccount));
    return jsonResponse({ account: newAccount, key: accountKey });
  }

  if (action === "login") {
    if (!existingRaw) {
      return jsonResponse(
        { error: "Không tìm thấy tài khoản. Vui lòng đăng ký lần đầu." },
        404
      );
    }
    const existing = JSON.parse(existingRaw);
    if (existing.password !== password) {
      return jsonResponse({ error: "Mật khẩu không đúng. Vui lòng thử lại." }, 401);
    }
    return jsonResponse({ account: existing, key: accountKey });
  }

  return jsonResponse({ error: "Hành động không hợp lệ." }, 400);
}
