(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['contacts'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('contacts', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
