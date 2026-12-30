(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['done'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('done', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
