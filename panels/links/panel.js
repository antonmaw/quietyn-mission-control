(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['links'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('links', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
