(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['usage'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('usage', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
