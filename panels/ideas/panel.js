(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['ideas'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('ideas', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
