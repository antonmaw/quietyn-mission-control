(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['repos'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('repos', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
