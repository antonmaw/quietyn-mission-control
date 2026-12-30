/* Read-only list of the skills folder. It shows text and paths; there is nothing to run here. */
(function (root) {
  root.MCPanels = root.MCPanels || {};

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function item(skill, text) {
    var link = /^https:\/\//.test(skill.link || "") ? skill.link : "";
    return '<li class="skill-item"><b>' + esc(skill.name) + "</b>" +
      (skill.linked ? ' <i class="badge">' + esc(text.linked || "Linked") + "</i>" : "") +
      "<p>" + esc(skill.description || text.empty || "No data") + "</p><code>" + esc(skill.path) + "</code>" +
      (link ? ' <a href="' + esc(link) + '" target="_blank" rel="noopener">' + esc(link.replace("https://", "")) + "</a>" : "") + "</li>";
  }

  function group(title, items, text) {
    if (!items.length) return "";
    return "<h3>" + esc(title) + " <span>" + items.length + '</span></h3><ul class="skill-list">' + items.map(function (skill) { return item(skill, text); }).join("") + "</ul>";
  }

  root.MCPanels.skills = {
    render: function (data, labels) {
      var text = labels || {};
      var items = ((((data || {}).sections || {}).skills || {}).data || {}).items || [];
      var own = items.filter(function (skill) { return skill.group !== "community"; });
      var community = items.filter(function (skill) { return skill.group === "community"; });
      return '<article class="panel skills-panel" data-panel="skills"><header class="panel-head"><h2>' + esc(text.panelSkills || "Skills") +
        '</h2><i class="badge">' + esc(text.skillsReadOnly || "Read only") + '</i></header><p class="muted">' +
        esc(text.skillsNote || "Read from the skills/ folder. Nothing here runs.") + '</p><div class="skills-scroll" data-scroll="skills" tabindex="0">' +
        (items.length ? group(text.skillsOwn || "Mission Control skills", own, text) + group(text.skillsCommunity || "Community skills", community, text)
          : '<p class="muted">' + esc(text.empty || "No data") + "</p>") + "</div></article>";
    },
  };
})(window);
