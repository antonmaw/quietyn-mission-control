(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['projects'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('projects', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
