window.addEventListener("message", (event) => {
  if (event.source !== window) return;
  const data = event.data;
  if (!data || data.source !== "NTU_GRADE_INTERCEPTOR" || !data.payload) {
    return;
  }

  chrome.storage.local.set({
    latestGradeCapture: data.payload
  });
});
