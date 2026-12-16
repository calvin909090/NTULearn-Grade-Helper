(() => {
  if (window.__NTU_GRADE_HOOKED__) return;
  window.__NTU_GRADE_HOOKED__ = true;

  function isGradeUrl(url) {
    if (!url) return false;
    const str = String(url);
    return str.includes("/learn/api/v1/courses/") && str.includes("grades");
  }

  function parseGradePayload(url, text) {
    try {
      const data = JSON.parse(text);
      if (!data || !Array.isArray(data.results)) return null;

      const items = data.results.map((row, idx) => {
        const displayGrade = row.displayGrade || {};
        const rawScore =
          row.score ??
          row.effectiveScore ??
          row.manualScore ??
          displayGrade.score ??
          null;
        const possible =
          row.pointsPossible ??
          row.possible ??
          null;
        const gradeText =
          displayGrade.text ??
          displayGrade.grade ??
          row.manualGrade ??
          "";
        const percentage =
          typeof rawScore === "number" &&
          typeof possible === "number" &&
          possible > 0
            ? Number(((rawScore / possible) * 100).toFixed(2))
            : null;

        return {
          index: idx,
          id: row.id ?? "",
          columnId: row.columnId ?? "",
          courseId: row.courseId ?? "",
          score: rawScore,
          pointsPossible: possible,
          percentage,
          gradeText,
          isOverride: Boolean(displayGrade.isOverride),
          status: row.status ?? row.manualStatus ?? "",
          raw: row
        };
      });

      return {
        url: String(url),
        capturedAt: new Date().toISOString(),
        count: items.length,
        items
      };
    } catch (_) {
      return null;
    }
  }

  function emitPayload(payload) {
    if (!payload) return;
    window.postMessage(
      {
        source: "NTU_GRADE_INTERCEPTOR",
        payload
      },
      "*"
    );
  }

  // 1. 拦截 fetch
  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const response = await origFetch.apply(this, args);
    try {
      const requestUrl =
        typeof args[0] === "string"
          ? args[0]
          : args[0] && args[0].url
            ? args[0].url
            : response.url;

      if (isGradeUrl(requestUrl)) {
        const cloned = response.clone();
        cloned
          .text()
          .then((txt) => {
            const parsed = parseGradePayload(requestUrl, txt);
            emitPayload(parsed);
          })
          .catch(() => {});
      }
    } catch (_) {}
    return response;
  };

  // 2. 兜底拦截 XMLHttpRequest
  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;

  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__ntuUrl = url;
    return origOpen.call(this, method, url, ...rest);
  };

  XMLHttpRequest.prototype.send = function (...args) {
    if (isGradeUrl(this.__ntuUrl)) {
      this.addEventListener("load", function () {
        try {
          if (typeof this.responseText === "string") {
            const parsed = parseGradePayload(this.__ntuUrl, this.responseText);
            emitPayload(parsed);
          }
        } catch (_) {}
      });
    }
    return origSend.apply(this, args);
  };
})();
