(function () {
  var PARENT_ORIGIN = window.location.origin;
  var state = { mode: "isolated", layout: "mobile", primaryId: null, modalOpen: false, selectedAtomId: null };

  /** Outline the selected atom across all mounted widgets (atoms live in shadow roots). */
  function applyHighlight() {
    document.querySelectorAll("nube-smart-block").forEach(function (host) {
      var sr = host.shadowRoot;
      if (!sr) return;
      sr.querySelectorAll("[data-nw-atom]").forEach(function (el) {
        var on = state.selectedAtomId && el.getAttribute("data-nw-atom") === state.selectedAtomId;
        el.style.outline = on ? "2px solid #2563eb" : "";
        el.style.outlineOffset = on ? "2px" : "";
      });
    });
  }

  // Click an atom → tell the parent (element inspector selection).
  document.addEventListener("click", function (e) {
    var path = e.composedPath ? e.composedPath() : [];
    for (var i = 0; i < path.length; i++) {
      var node = path[i];
      if (node && node.getAttribute && node.getAttribute("data-nw-atom")) {
        window.parent.postMessage(
          { type: "nw-atom-selected", atomId: node.getAttribute("data-nw-atom") },
          PARENT_ORIGIN,
        );
        return;
      }
    }
  });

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
        element_styles: b.element_styles,
        render_mode: b.render_mode,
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

    window.setTimeout(applyHighlight, 0);
    window.parent.postMessage({ type: "nw-preview-mounted" }, PARENT_ORIGIN);
  }

  window.addEventListener("message", function (e) {
    if (e.origin !== PARENT_ORIGIN) return;
    var data = e.data;
    if (!data || typeof data.type !== "string") return;

    if (data.type === "nw-preview-update") {
      if (data.mode) setMode(data.mode);
      if (data.layout) setLayout(data.layout);
      state.selectedAtomId = data.selectedAtomId || null;
      if (data.blocks) mountBlocks(data.blocks, data.primaryId, data.modalOpen);
      else applyHighlight();
    }
    if (data.type === "nw-preview-ping") {
      window.parent.postMessage({ type: "nw-preview-ready" }, PARENT_ORIGIN);
    }
  });

  setMode("isolated");
  window.parent.postMessage({ type: "nw-preview-ready" }, PARENT_ORIGIN);
})();
