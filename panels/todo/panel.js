(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['todo'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('todo', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
