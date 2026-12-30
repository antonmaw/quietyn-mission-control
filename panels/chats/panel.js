(function (root) {
  root.MCPanels = root.MCPanels || {};
  root.MCPanels['chats'] = {
    render: function (data, text) {
      return root.MCShell && root.MCShell.renderPanel
        ? root.MCShell.renderPanel('chats', data, text)
        : '';
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
