(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['routines'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('routines', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
