// Marks an element on the public site as editable in the visual editor (/admin/editor).
// `path` names the setting: "ui.navGuides", "home.hubTitle", "courses.agents-course" (a whole course),
// "home.scenes.2" (a whole scene). `live`: the element shows the value as is, so the editor can
// update it while typing. Attributes only; visitors see no difference.
export const ed = (path: string, live = true) => (live ? { "data-edit": path, "data-live": "" } : { "data-edit": path });
