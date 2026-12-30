/* The card of one prospect on the street map. Everything from the CSV and the JSON files is written as text, never as HTML. */
(function (root) {
  "use strict";

  /* The five statuses of the CSV, in campaign order, with the colour of their pins. */
  const STATUSES = {
    pending: { colour: "#f5c534", label: "stagePending", stage: "streetStageOpen" },
    visited: { colour: "#ff1493", label: "stageVisited", stage: "streetStageOpen" },
    interested: { colour: "#ff9034", label: "stageInterested", stage: "streetStageOpen" },
    not_interested: { colour: "#b27a45", label: "stageNotInterested", stage: "streetStageDeclined" },
    client: { colour: "#3ddc7a", label: "stageClient", stage: "streetStageClient" },
  };

  const PITCH = [
    ["script", "streetPitchScript"],
    ["pains", "streetPitchPains"],
    ["study", "streetPitchStudy"],
    ["ice_breakers", "streetPitchIce"],
  ];

  /* "Name (Legal name)" in the CSV becomes a title and a second line. */
  function splitName(name) {
    const parts = /^(.*\S)\s*(\([^()]+\))$/.exec(name);
    return parts ? [parts[1], parts[2]] : [name, ""];
  }

  function httpsUrl(value) {
    return typeof value === "string" && value.startsWith("https://") ? value : "";
  }

  function dateTime(iso) {
    return String(iso || "").replace("T", " ").slice(0, 16);
  }

  function node(tag, className, text) {
    const item = document.createElement(tag);
    if (className) item.className = className;
    if (text != null) item.textContent = text;
    return item;
  }

  function link(href, text, className) {
    const item = node("a", className, text);
    item.href = href;
    item.target = "_blank";
    item.rel = "noopener noreferrer";
    return item;
  }

  function field(list, label, value, linkText) {
    const cell = node("dd");
    if (linkText && httpsUrl(value)) cell.appendChild(link(value, linkText));
    else cell.textContent = value == null || value === "" ? "—" : String(value);
    list.append(node("dt", "", label), cell);
  }

  function stageBox(row, t) {
    const box = node("section", "st-stage");
    box.appendChild(node("p", "st-stage-label", t(STATUSES[row.status].stage)));
    const list = node("dl");
    field(list, t("streetService"), row.service);
    field(list, t("streetFee"), row.price_eur);
    box.appendChild(list);
    return box;
  }

  function pitchBox(row, t) {
    const pitch = row.pitch;
    const box = node("details", "st-pitch");
    box.appendChild(node("summary", "", t("streetPitch")));
    const body = node("div", "st-pitch-body");
    PITCH.forEach(([key, label]) => {
      body.appendChild(node("h3", "", t(label)));
      if (!pitch[key]) {
        body.appendChild(node("p", "st-pitch-empty", t("streetPitchEmpty")));
      } else if (Array.isArray(pitch[key])) {
        const list = node("ul");
        pitch[key].forEach((line) => list.appendChild(node("li", "", line)));
        body.appendChild(list);
      } else {
        body.appendChild(node("p", "", pitch[key]));
      }
    });
    const foot = [pitch.author, pitch.updated_at].filter(Boolean).join(" · ");
    if (foot) body.appendChild(node("p", "st-pitch-foot", foot));
    box.appendChild(body);
    return box;
  }

  function visitLine(row, t) {
    const visit = row.visit;
    const before = visit.previous_status && t("streetVisitBefore").replace("{status}", t(STATUSES[visit.previous_status].label));
    if (visit.active) return t("stageVisited") + ". " + before;
    if (row.status === "visited") return t("streetVisitNoRecord");
    return visit.visited_at && !visit.undone ? t("streetVisitLast").replace("{date}", dateTime(visit.visited_at)) + " " + before : "";
  }

  /* `options` is {t, canMark, notice, onVisit(action, button)}. */
  function visitBox(row, options) {
    const t = options.t, active = Boolean(row.visit.active);
    const box = node("div", "st-visit");
    if (options.canMark) {
      const button = node("button", active ? "st-visit-button undo" : "st-visit-button",
        active ? t("streetVisitUndo").replace("{date}", dateTime(row.visit.visited_at)) : t("streetVisitMark"));
      button.type = "button";
      button.addEventListener("click", () => {
        button.disabled = true;
        button.textContent = t(active ? "streetVisitUndoing" : "streetVisitSaving");
        options.onVisit(active ? "undo" : "mark");
      });
      box.appendChild(button);
    }
    const notice = options.notice;
    const text = notice ? notice.text : [visitLine(row, t), options.canMark ? "" : t("streetVisitReadOnly")].filter(Boolean).join(" ");
    const line = node("p", "st-visit-line" + (notice ? " " + notice.kind : ""), text);
    line.setAttribute("role", "status");
    box.appendChild(line);
    return box;
  }

  function fields(row, t) {
    const list = node("dl", "st-fields");
    field(list, t("streetId"), row.id);
    field(list, t("streetAdded"), row.added_at);
    field(list, t("conquestSector"), row.sector);
    field(list, t("conquestAddress"), row.address);
    field(list, t("streetLatitude"), row.lat);
    field(list, t("streetLongitude"), row.lon);
    field(list, "Google Maps", row.maps_url, t("streetOpenMaps"));
    field(list, t("conquestPhone"), row.phone);
    field(list, t("conquestWebsite"), row.website, row.website.replace(/^https:\/\//, ""));
    field(list, t("streetStatus"), t(STATUSES[row.status].label));
    field(list, t("streetReason"), row.reason);
    field(list, t("conquestNotes"), row.notes);
    field(list, t("conquestUpdated"), dateTime(row.updated_at));
    return list;
  }

  function build(row, options) {
    const t = options.t, [title, legal] = splitName(row.name);
    const card = document.createDocumentFragment();
    card.appendChild(node("h2", "", title));
    if (legal) card.appendChild(node("p", "st-legal", legal));
    card.append(stageBox(row, t), pitchBox(row, t), visitBox(row, options), fields(row, t));
    if (httpsUrl(row.maps_url)) card.appendChild(link(row.maps_url, t("streetOpenMaps"), "st-maps-button"));
    return card;
  }

  const api = { STATUSES: STATUSES, splitName: splitName, httpsUrl: httpsUrl, dateTime: dateTime, stageBox: stageBox, visitLine: visitLine, visitBox: visitBox, fields: fields, build: build };
  root.StreetCard = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
