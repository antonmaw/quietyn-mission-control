(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['watcher'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('watcher', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
