(function () {
  var PARENT_ORIGIN = window.location.origin;
  var state = { mode: "isolated", layout: "mobile", primaryId: null, modalOpen: false };

  function cleanup() {
    document.querySelectorAll("nube-smart-block").forEach(function (n) {
      n.remove();
    });
    document.querySelectorAll("body > .nw-modal-overlay").forEach(function (n) {
      n.remove();
    });
    document.querySelectorAll("body > .nw-reels-overlay").forEach(function (n) {
      n.remove();
    });
  }

  function setMode(mode) {
    state.mode = mode === "context" ? "context" : "isolated";
    document.body.classList.remove("nw-mode-isolated", "nw-mode-context");
    document.body.classList.add(state.mode === "context" ? "nw-mode-context" : "nw-mode-isolated");
  }

  function setLayout(layout) {
    state.layout = layout === "desktop" ? "desktop" : "mobile";
    document.body.classList.toggle("nw-layout-desktop", state.layout === "desktop");
  }

  function openPrimaryModal() {
    if (!state.modalOpen || !state.primaryId) return;
    document.querySelectorAll("nube-smart-block").forEach(function (host) {
      if (host.block && host.block.instance_id === state.primaryId && host.block.definition_key === "content-modal") {
        var btn = host.shadowRoot && host.shadowRoot.querySelector(".nw-cta");
        if (btn) btn.click();
      }
    });
  }

  function mountBlocks(blocks, primaryId, modalOpen) {
    if (!window.NubeWidgets || !window.NubeWidgets.mount) {
      console.warn("[preview] runtime not loaded");
      return;
    }
    cleanup();
    state.primaryId = primaryId;
    state.modalOpen = Boolean(modalOpen);

    var renderable = blocks.map(function (b) {
      return {
        instance_id: b.instance_id,
        definition_key: b.definition_key,
        structural_variant: b.structural_variant,
        theme: b.theme,
        config: b.config,
        priority: b.priority != null ? b.priority : 0,
        anchor: b.anchor,
      };
    });

    window.NubeWidgets.mount({
      preview: true,
      response: {
        storeId: "00000000-0000-0000-0000-000000000000",
        location: "pdp",
        ingestUrl: window.location.origin + "/ingest/v1/events",
        blocks: renderable,
      },
    });

    if (state.modalOpen) {
      window.setTimeout(openPrimaryModal, 60);
    }

    window.parent.postMessage({ type: "nw-preview-mounted" }, PARENT_ORIGIN);
  }

  window.addEventListener("message", function (e) {
    if (e.origin !== PARENT_ORIGIN) return;
    var data = e.data;
    if (!data || typeof data.type !== "string") return;

    if (data.type === "nw-preview-update") {
      if (data.mode) setMode(data.mode);
      if (data.layout) setLayout(data.layout);
      if (data.blocks) mountBlocks(data.blocks, data.primaryId, data.modalOpen);
    }
    if (data.type === "nw-preview-ping") {
      window.parent.postMessage({ type: "nw-preview-ready" }, PARENT_ORIGIN);
    }
  });

  setMode("isolated");
  window.parent.postMessage({ type: "nw-preview-ready" }, PARENT_ORIGIN);
})();
