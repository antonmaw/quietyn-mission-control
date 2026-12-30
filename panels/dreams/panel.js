(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['dreams'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('dreams', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
