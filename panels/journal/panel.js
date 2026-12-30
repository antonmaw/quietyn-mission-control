(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['journal'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('journal', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
