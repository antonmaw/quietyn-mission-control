(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['social'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('social', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
