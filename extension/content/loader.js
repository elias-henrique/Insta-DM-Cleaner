/**
 * Content-script entry point.
 *
 * Manifest V3 content scripts cannot be ES modules, so this small classic script
 * loads the real, module-based application with a dynamic import.
 */
(async () => {
  if (globalThis.__igdmLoaded) return;
  globalThis.__igdmLoaded = true;

  try {
    const { start } = await import(chrome.runtime.getURL("content/main.js"));
    await start();
  } catch (error) {
    console.error("[IGDM] Failed to start:", error);
  }
})();
