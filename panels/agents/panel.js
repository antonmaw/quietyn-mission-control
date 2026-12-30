(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['agents'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('agents', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
