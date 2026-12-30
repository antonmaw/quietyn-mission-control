(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['pipeline'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('pipeline', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
