/**
 * Define a set of template paths to pre-load
 * Pre-loaded templates are compiled and cached for fast access when rendering
 * @return {Promise}
 */
export const preloadHandlebarsTemplates = async function() {

  // Define template paths to load
  const templatePaths = [
    // Attribute list partial.
    "systems/mutants-and-masterminds-3e/templates/parts/apparence.html",
    "systems/mutants-and-masterminds-3e/templates/parts/options.html",
    "systems/mutants-and-masterminds-3e/templates/parts/informations-limited.html",
    "systems/mutants-and-masterminds-3e/templates/parts/effects.html",
    // Ficha de personagem (estilo herói).
    "systems/mutants-and-masterminds-3e/templates/hero/banner.html",
    "systems/mutants-and-masterminds-3e/templates/hero/side.html",
    "systems/mutants-and-masterminds-3e/templates/hero/combate.html",
    "systems/mutants-and-masterminds-3e/templates/hero/ataques.html",
    "systems/mutants-and-masterminds-3e/templates/hero/manobras.html",
    "systems/mutants-and-masterminds-3e/templates/hero/velocidade.html",
    "systems/mutants-and-masterminds-3e/templates/hero/pericias.html",
    "systems/mutants-and-masterminds-3e/templates/hero/poderes.html",
    "systems/mutants-and-masterminds-3e/templates/hero/poder.html",
    "systems/mutants-and-masterminds-3e/templates/hero/vantagens.html",
    "systems/mutants-and-masterminds-3e/templates/hero/quirks.html",
    "systems/mutants-and-masterminds-3e/templates/hero/perfil.html",
    "systems/mutants-and-masterminds-3e/templates/limited-personnage-sheet.html",
    "systems/mutants-and-masterminds-3e/templates/limited-qg-sheet.html",
    "systems/mutants-and-masterminds-3e/templates/limited-vehicule-sheet.html",
    "systems/mutants-and-masterminds-3e/templates/dialog/parts/repeat.html",
  ];

  // Load the template parts
  return foundry.applications.handlebars.loadTemplates(templatePaths);
};