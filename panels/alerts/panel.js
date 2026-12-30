(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['alerts'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('alerts', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
