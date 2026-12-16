let currentPayload = null;

function render(payload) {
  currentPayload = payload;
  const metaEl = document.getElementById("meta");
  const contentEl = document.getElementById("content");

  if (!payload || !Array.isArray(payload.items) || payload.items.length === 0) {
    metaEl.textContent = "尚未抓到 grades 接口数据：请先打开 NTU Learn 成绩页并刷新。";
    contentEl.innerHTML = `<div class="empty">刷新成绩页面后，再次点击插件图标查看。</div>`;
    return;
  }

  metaEl.textContent = `抓取时间：${payload.capturedAt} | 条目数：${payload.count}`;

  const rowsHtml = payload.items
    .map((item) => {
      const pctText = item.percentage !== null ? `${item.percentage}%` : "-";
      const scoreText = item.score !== null ? String(item.score) : "无";
      const possibleText =
        item.pointsPossible !== null ? String(item.pointsPossible) : "-";
      const gradeText = item.gradeText || "-";

      return `
        <tr>
          <td>${item.columnId || "-"}</td>
          <td><strong>${scoreText}</strong></td>
          <td>${possibleText}</td>
          <td>${pctText}</td>
          <td>${gradeText}</td>
        </tr>
      `;
    })
    .join("");

  contentEl.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>columnId</th>
          <th>得分</th>
          <th>满分</th>
          <th>百分比</th>
          <th>等级</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;
}

document.getElementById("clearBtn").addEventListener("click", () => {
  chrome.storage.local.remove("latestGradeCapture", () => {
    render(null);
  });
});

document.getElementById("exportBtn").addEventListener("click", () => {
  if (!currentPayload) return;
  const blob = new Blob([JSON.stringify(currentPayload, null, 2)], {
    type: "application/json"
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ntulearn_grades_${Date.now()}.json`;
  a.click();
  URL.revokeObjectURL(url);
});

chrome.storage.local.get(["latestGradeCapture"], (res) => {
  render(res.latestGradeCapture || null);
});
