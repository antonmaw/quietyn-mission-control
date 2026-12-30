(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['automations'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('automations', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
