(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['waiting'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('waiting', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
