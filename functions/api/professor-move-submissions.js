import { requireProfessor, jsonResponse, nowSec, ensureSubmissionSchema, ensureAssignmentSchema } from "./_utils.js";

/* POST /api/professor-move-submissions — 잘못 제출된 제출물을 "잘못 제출" 과제함으로 모으기 (2026-12-12, 교수 전용)
   body: { fromAssignmentId }
   과제 종류 제한(2026-09-12)이 생기기 전에는 학생이 아무 탭에서나 낼 수 있어서, 예컨대 「글쓰기」 과제함에
   플롯을 낸 제출물이 남아 있다. 그런 제출물(과제함 종류와 다른 종류)을 모두, 같은 분반에 새로 만든
   「원래 과제명 (잘못 제출)」 과제함으로 옮긴다. 기존 플롯 과제함으로 옮기면 플롯 과제가 여러 개일 때
   서로 섞이므로, 원래 과제함마다 따로 모아둔다.
   - 새 과제함: 종류 미지정 · 제출 닫힘 · 기한 없음(학생이 거기로 새로 낼 수 없음). 이미 있으면 그것을 다시 쓴다.
   - (학생, 종류)의 모든 차수가 함께 가고, 첨삭·점수·확인 표시는 제출물에 붙어 있어 그대로 따라간다.
   - 옮긴 곳에서 (학생, 종류)마다 제출 시각 순으로 차수(submit_round)를 다시 매긴다. */
const WRONG_SUFFIX = " (잘못 제출)";

export async function onRequestPost({ request, env }) {
  const auth = await requireProfessor(request, env);
  if (!auth) return jsonResponse({ error: "교수 계정만 접근할 수 있습니다." }, 403);
  await ensureSubmissionSchema(env);
  await ensureAssignmentSchema(env);

  let body;
  try { body = await request.json(); } catch (e) { return jsonResponse({ error: "잘못된 요청입니다." }, 400); }
  const fromId = Number(body && body.fromAssignmentId);
  if (!fromId) return jsonResponse({ error: "잘못된 요청입니다." }, 400);

  const from = await env.DB.prepare(
    "SELECT id, title, class_id, type FROM assignments WHERE id = ? AND prof_id = ?"
  ).bind(fromId, auth.user.id).first();
  if (!from) return jsonResponse({ error: "과제를 찾을 수 없습니다." }, 404);
  if (!from.type) return jsonResponse({ error: "종류가 지정되지 않은 과제함은 정리할 것이 없습니다." }, 400);

  const { results: wrongRows } = await env.DB.prepare(
    "SELECT id, student_id, type FROM submissions WHERE assignment_id = ? AND type <> ?"
  ).bind(fromId, from.type).all();
  const rows = wrongRows || [];
  if (!rows.length) return jsonResponse({ ok: true, moved: 0 });

  /* "잘못 제출" 과제함 — 같은 분반 · 같은 제목이면 다시 쓴다 */
  const title = String(from.title || "").trim() + WRONG_SUFFIX;
  let target = await env.DB.prepare(
    "SELECT id FROM assignments WHERE prof_id = ? AND title = ? AND " + (from.class_id == null ? "class_id IS NULL" : "class_id = ?")
  ).bind(...[auth.user.id, title].concat(from.class_id == null ? [] : [from.class_id])).first();
  let created = false;
  if (!target) {
    const r = await env.DB.prepare(
      "INSERT INTO assignments (prof_id, title, due_at, open, class_id, type, created_at) VALUES (?, ?, NULL, 0, ?, NULL, ?)"
    ).bind(auth.user.id, title, from.class_id == null ? null : from.class_id, nowSec()).run();
    target = { id: r.meta.last_row_id };
    created = true;
  }

  const ids = rows.map((r) => r.id);
  let moved = 0;
  for (let i = 0; i < ids.length; i += 90) {
    const chunk = ids.slice(i, i + 90);
    const r = await env.DB.prepare(
      "UPDATE submissions SET assignment_id = ? WHERE assignment_id = ? AND id IN (" + chunk.map(() => "?").join(",") + ")"
    ).bind(target.id, fromId, ...chunk).run();
    moved += (r && r.meta && r.meta.changes) || 0;
  }

  /* 차수 다시 매기기 — 옮긴 곳에서 (학생, 종류)마다 제출 시각 순 (submit_round 컬럼이 없으면 건너뜀) */
  const pairs = [...new Map(rows.map((r) => [r.student_id + "|" + r.type, r])).values()];
  for (const p of pairs) {
    try {
      const { results } = await env.DB.prepare(
        "SELECT id FROM submissions WHERE assignment_id = ? AND student_id = ? AND type = ? ORDER BY submitted_at, id"
      ).bind(target.id, p.student_id, p.type).all();
      const list = results || [];
      if (list.length) {
        await env.DB.batch(list.map((row, idx) =>
          env.DB.prepare("UPDATE submissions SET submit_round = ? WHERE id = ?").bind(idx + 1, row.id)));
      }
    } catch (e) {}
  }

  return jsonResponse({ ok: true, moved, targetId: target.id, targetTitle: title, created });
}
