(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['parked'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('parked', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
