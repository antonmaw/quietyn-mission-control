(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['bots'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('bots', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
